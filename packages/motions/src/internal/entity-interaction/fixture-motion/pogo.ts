import { AutoMovieEngineMotionHop, type IAutoMovieEngineRefusal } from "@automovie/engine";
import type { IAutoMovieMotionFixture, IAutoMovieMotionPose } from "@automovie/interface";
import { admitFixtureRange } from "../fixtureAdmission";
import type { AutoMovieMotionFixture } from "../../../entity/AutoMovieMotionFixture";

/**
 * Bounce a pogo stick repeatedly against one fixed ground point.
 *
 * Put the tip at `-hop.leg` on the model's Y axis in its rest pose. The
 * pogo body drops during stance while the tip's positive prismatic travel
 * keeps its contact fixed. The spring returns to rest before flight. Each
 * touchdown, takeoff and apex uses the same film clock as the entity pose.
 *
 * @param props The stick rig, first touchdown and spring-mass settings.
 * @returns The posed stick or the original hop or fixture refusal.
 * @see {@link AutoMovieEngineMotionHop.prepare} for the spring and flight phases.
 * @see {@link https://github.com/erincatto/box2d/blob/178495ba35695aefe9c321e569d2277f06db3b90/src/prismatic_joint.c | Box2D's axial spring and joint limits, MIT}
 * @see {@link https://github.com/ethz-adrl/towr/blob/d6c6787aba07302b44cb6e19b9356abdb34be594/towr/src/monoped_gait_generator.cc | TOWR's alternating support and flight, BSD-3-Clause}
 */
export function pogo<Link extends string>(
  props: AutoMovieMotionFixture.IPogo<Link>,
):
  | IAutoMovieMotionFixture.ISuccess<Link>
  | IAutoMovieMotionFixture.IFailure
  | IAutoMovieEngineRefusal<AutoMovieEngineMotionHop.RefusalKind> {
  const { entity, tip, start, hop }: AutoMovieMotionFixture.IPogo<Link> = props;
  const joint = entity.rig.bones.find(({ bone }) => bone === tip)?.joint;
  if (
    joint?.type !== "prismatic" ||
    joint.coupling !== undefined ||
    joint.interlock !== undefined
  )
    return {
      success: false,
      axis: "tip",
      value: tip,
      feasible: null,
      reason: "The tip requires an independent prismatic joint.",
      fix: "Name a free prismatic tip link with travel along +Y.",
    };
  const startRefusal = admitFixtureRange(
    "start",
    start,
    null,
    null,
    "s",
    Number.isFinite(start),
  );
  if (startRefusal !== null) return startRefusal;
  const result = AutoMovieEngineMotionHop.prepare({
    ...hop,
    direction: { x: 0, y: 0, z: 1 },
    distance: 0,
  });
  if (!result.success) return result;
  const { end, hops, instants, at, sample } = result.value;
  const { min, max } = joint.limit;
  const compression: number = hops[0]!.compression;
  const travelRefusal =
    admitFixtureRange("tip.limit.min", min, null, 0, "m", min <= 0) ??
    admitFixtureRange(
      "tip.limit.max", max, compression, null, "m", max >= compression,
    );
  if (travelRefusal !== null) return travelRefusal;
  const length: number = hop.leg;
  const endTime: number = start + end;
  const cues = instants.map(({ time, label }) => ({
    time: start + time,
    name: label,
  }));
  if (
    !Number.isFinite(endTime) ||
    cues.some(({ time }, index) => index > 0 && time <= cues[index - 1]!.time)
  )
    return {
      success: false,
      axis: "start",
      value: start,
      feasible: null,
      reason: "The placed hop cues cannot be distinguished on the film clock.",
      fix: "Use a start closer to zero.",
    };
  const local = (t: number): number => (t === endTime ? end : t - start);
  return {
    success: true,
    plan: {
      entity,
      start,
      end: endTime,
      cycles: [],
      instants: cues,
      pose: (t: number): IAutoMovieMotionPose<Link> => {
        const { frame, leg } = sample(local(t));
        return {
          root: frame.transform,
          links: {},
          travels: { [tip]: length - leg } as IAutoMovieMotionPose<Link>["travels"],
        };
      },
      rate: (t: number) => at(local(t)),
    },
  };
}
