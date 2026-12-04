import { AutoMovieEngineGravity, AutoMovieEngineMotionCycle } from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFixture,
  IAutoMovieMotionPose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { admitFixtureRange, admitFixtureRevoluteJoint } from "../fixtureAdmission";

/**
 * Swing a pumped playground swing.
 *
 * The seat is a simple pendulum of the hanging length to the seated centre of
 * mass, with angular frequency `ω = sqrt(g / length)`. Each half swing runs
 * from one turning point to the next on a cosine whose ends are those points,
 * `θ = (a + b) / 2 + ((a − b) / 2) cos(ω τ)`, so the seat is still at each
 * turning point and its path stays smooth while the amplitude grows. A pumped
 * half swing ends one increment wider than it began, capped at 59 degrees;
 * the rest keep their amplitude. The hanger's value is the swing angle. The
 * plan publishes the `swing` cycle, one turn per two half swings, and a
 * `turn<k>` instant at each turning point after the first.
 *
 * @param props The frame, its hanger, the pendulum and the pumping.
 * @returns The plan, or a refusal: a hanger the rig lacks or that is not
 *   revolute, a length that is not positive, a start at 60 degrees or more,
 *   or an increment outside `[0, 15)`, or more pumps than half swings.
 */
export function swing<Link extends string>(
  props: IAutoMovieMotionFixture.ISwingProps<Link>,
): IAutoMovieMotionFixture.ISuccess<Link> | IAutoMovieMotionFixture.IFailure {
  const root: IAutoMovieRigidTransform = props.placement;
  const refused: IAutoMovieMotionFixture.IFailure | null =
    admitFixtureRevoluteJoint(props.entity, props.hanger, "hanger") ??
    admitFixtureRange(
      "length",
      props.length,
      0,
      null,
      "m",
      props.length > 0,
    ) ??
    admitFixtureRange(
      "start",
      props.start,
      -60,
      60,
      "degrees",
      Math.abs(props.start) < 60,
    ) ??
    admitFixtureRange(
      "increment",
      props.increment,
      0,
      15,
      "degrees",
      props.increment >= 0 && props.increment < 15,
    ) ??
    admitFixtureRange(
      "pumps",
      props.pumps,
      0,
      props.halves,
      "",
      props.pumps >= 0 && props.pumps <= props.halves,
    );
  if (refused !== null) return refused;
  const omega: number = Math.sqrt(
    AutoMovieEngineGravity.STANDARD / props.length,
  );
  const half: number = Math.PI / omega;
  const turns: number[] = [props.start];
  for (let k: number = 0; k < props.halves; ++k) {
    const amplitude: number = Math.min(
      59,
      Math.abs(turns[k]!) + (k < props.pumps ? props.increment : 0),
    );
    turns.push(turns[k]! >= 0 ? -amplitude : amplitude);
  }
  function angle(t: number): number {
    if (props.halves === 0) return props.start;
    const localTime: number = t - props.epoch;
    const k: number = Math.max(
      0,
      Math.min(props.halves - 1, Math.floor(localTime / half)),
    );
    const tau: number = Math.max(0, Math.min(half, localTime - k * half));
    const from: number = turns[k]!;
    const to: number = turns[k + 1]!;
    return (from + to) / 2 + ((from - to) / 2) * Math.cos(omega * tau);
  }
  const end: number = props.epoch + props.halves * half;
  return {
    success: true,
    plan: {
      entity: props.entity,
      start: props.epoch,
      end: end,
      pose: (t: number): IAutoMovieMotionPose<Link> => ({
        root,
        links: {},
        travels: { [props.hanger]: angle(t) } as Partial<
          Record<Link, number>
        >,
      }),
      rate: (): null => null,
      cycles:
        props.halves === 0
          ? []
          : [
              AutoMovieEngineMotionCycle.prepareFromTime({
                name: "swing",
                start: props.epoch,
                end,
                frequency: 1 / (2 * half),
              }),
            ],
      instants: turns.slice(1).map(
        (_: number, i: number): IAutoMovieMotionEntityPlan.IInstant => ({
          name: `turn${i + 1}`,
          time: props.epoch + (i + 1) * half,
        }),
      ),
    },
  };
}
