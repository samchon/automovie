import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStiltWalk,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  AutoMovieHumanSide,
  IAutoMovieVector3,
  IAutoMovieMotionHumanDanceFootKey,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanDanceTrajectory,
  IAutoMovieMotionPropWear,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieAffordance,
} from "@automovie/interface";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";

import type { IStiltWalkPacing } from "./IStiltWalkPacing";
import { stiltWalkPacing } from "./stiltWalkPacing";
import { STILT_WALK_PERIOD } from "./STILT_WALK_PERIOD";
import { STILT_WALK_SWING } from "./STILT_WALK_SWING";
import { STILT_WALK_LIFT } from "./STILT_WALK_LIFT";
import { prepareExerciseKeyFrom } from "../exercise-keys/prepareExerciseKeyFrom";
import { prepareDanceFootworkFeet } from "../dance-choreography/prepareDanceFootworkFeet";
import { danceFootworkCompose } from "../dance-choreography/danceFootworkCompose";
import { danceFootworkOver } from "../dance-choreography/danceFootworkOver";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { STILT_WALK_ON } from "./STILT_WALK_ON";

/**
 * Plan a stilt walk.
 *
 * @param context The action's context.
 * @returns The plan.
 * @throws When a stilt lacks its foot or tip, an entry foot is off its
 *   platform, or the step count is not a positive whole number.
 */
export function planStiltWalk(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStiltWalk.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanStiltWalk.IParams = context.params;
  const body: IAutoMovieMotionHumanBody = context.body;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const ankle: number = body.rest[AutoMovieEngineBoneIndex.leftFoot]!.y;
  const top: Record<AutoMovieHumanSide, number> = {
    left: platform(context, p.stilts.left, "left", ankle),
    right: platform(context, p.stilts.right, "right", ankle),
  };

  // The way: from the feet's middle to the stop, short steps.
  const start: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    context.entry.feet.left.ankle,
    context.entry.feet.right.ankle,
  )(0.5);
  const way: IAutoMovieVector3 = {
    x: p.to.x - start.x,
    y: 0,
    z: p.to.z - start.z,
  };
  const length: number = AutoMovieEngineVector3.length(way);
  const along: IAutoMovieVector3 =
    length > 1e-6
      ? AutoMovieEngineVector3.normalize(way)
      : AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
            entry.yaw,
          ),
          {
            x: 0,
            y: 0,
            z: 1,
          },
        );
  const { steps, stride, duration }: IStiltWalkPacing = stiltWalkPacing(
    length,
    body.measure.hipHeight,
    p.steps,
  );
  // Each side's keys as asked: a key leaves its place `SWING` of a step
  // before the next one lands.
  const asked: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanDanceFootKey[]
  > = {
    left: [stood(context, "left")],
    right: [stood(context, "right")],
  };
  const instants: IAutoMovieMotionClockInstant[] = [];
  // Footfall k: the right foot first, each foot passing the other by a
  // stride, the last one closing beside it.
  for (let k: number = 1; k <= steps; k++) {
    const side: AutoMovieHumanSide = k % 2 === 1 ? "right" : "left";
    const reach: number = Math.min(length, k * stride);
    const at: number = (k - 1) * STILT_WALK_PERIOD + STILT_WALK_SWING * STILT_WALK_PERIOD;
    const from: IAutoMovieMotionHumanFoot.IPlacement = asked[side][0]!.place;
    asked[side].push({
      time: at,
      leave: Infinity,
      place: {
        ankle: AutoMovieEngineVector3.add(
          from.ankle,
          AutoMovieEngineVector3.scale(along, reach),
        ),
        rotation: from.rotation,
      },
      bears: true,
      clearance: STILT_WALK_LIFT,
    });
    instants.push({ name: `step${k}`, time: at });
  }
  function sealed(
    list: readonly IAutoMovieMotionHumanDanceFootKey[],
  ): IAutoMovieMotionHumanDanceFootKey[] {
    return list.map(
      (
        key: IAutoMovieMotionHumanDanceFootKey,
        i: number,
      ): IAutoMovieMotionHumanDanceFootKey => ({
        ...key,
        leave:
          i + 1 < list.length
            ? Math.max(key.time, list[i + 1]!.time - STILT_WALK_SWING * STILT_WALK_PERIOD)
            : duration,
      }),
    );
  }
  const keys: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanDanceFootKey[]
  > = { left: sealed(asked.left), right: sealed(asked.right) };
  instants.push({ name: "relax", time: duration - STILT_WALK_PERIOD / 2 });

  const arms: IAutoMovieMotionHumanPosture["joints"] = prepareExerciseKeyFrom(
    body,
  )({}, { shoulder: 15, raise: 35, elbow: 30 }).joints;
  const trajectory: IAutoMovieMotionHumanDanceTrajectory = {
    end: duration,
    left: keys.left,
    right: keys.right,
    hips: (): IAutoMovieVector3 => entry.root,
    yaw: (): number => entry.yaw,
    joints: (): IAutoMovieMotionHumanPosture["joints"] => arms,
    instants,
  };
  // The feet bear at the platforms' height; each stilt is strapped on its
  // foot, riding it from the start as a worn prop.
  const support = {
    kind: "ground",
    height: (top.left + top.right) / 2,
  } as const;
  const feet = prepareDanceFootworkFeet(body, trajectory, support);
  const plan: IAutoMovieMotionHumanActionPlan = danceFootworkCompose(
    body,
    entry,
    {
      ...trajectory,
      hips: danceFootworkOver(body, context.entry, trajectory.yaw, feet, 0),
    },
    support,
    feet,
  );
  const wears: IAutoMovieMotionPropWear[] = (["left", "right"] as const).map(
    (side: AutoMovieHumanSide): IAutoMovieMotionPropWear => ({
      prop: p.stilts[side],
      bone: side === "left" ? "leftFoot" : "rightFoot",
      start: 0,
    }),
  );
  return { ...plan, wears };
}

/**
 * The entry stance's key.
 */
function stood(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStiltWalk.IParams>,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanDanceFootKey {
  return {
    time: 0,
    leave: Infinity,
    place: {
      ankle: context.entry.feet[side].ankle,
      rotation: context.entry.feet[side].rotation,
    },
    bears: true,
    clearance: 0,
  };
}

/**
 * A stilt's platform height, checked under its foot.
 */
function platform(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStiltWalk.IParams>,
  subject: string,
  side: AutoMovieHumanSide,
  ankle: number,
): number {
  const read: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const placed: IAutoMovieRigidTransform = read.frame(context.offset);
  function find(id: string): IAutoMovieVector3 {
    const found: IAutoMovieAffordance | undefined = (
      read.prop.affordances ?? []
    ).find((a: IAutoMovieAffordance): boolean => a.id === id);
    if (found === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "stilts",
        value: subject,
        reason: `${subject} declares no ${id}`,
        fix: "wear stilts that declare a foot platform and a tip",
      });
    return AutoMovieEngineVector3.add(
      placed.position,
      AutoMovieEngineQuaternion.rotateVector(
        placed.rotation,
        found.frame.translation,
      ),
    );
  }
  const foot: IAutoMovieVector3 = find("foot");
  find("tip");
  const at: IAutoMovieVector3 = context.entry.feet[side].ankle;
  const off: number = Math.hypot(at.x - foot.x, at.z - foot.z);
  const high: number = Math.abs(at.y - ankle - foot.y);
  if (off > STILT_WALK_ON + 0.1 || high > STILT_WALK_ON)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "stilts",
      value: subject,
      reason: `the ${side} foot stands ${(off * 1000).toFixed(0)} mm beside and ${(high * 1000).toFixed(0)} mm off its stilt's platform`,
      fix: "stand on the stilts before walking on them",
    });
  return foot.y;
}
