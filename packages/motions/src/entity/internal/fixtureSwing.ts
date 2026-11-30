import {
  AutoMovieEngineGravity,
  AutoMovieEngineMotionCycle,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFixture,
  IAutoMovieMotionPose,
} from "@automovie/interface";

import { fixtureAdmission } from "./fixtureAdmission";
import { fixtureFrame } from "./fixtureFrame";

/*
 * A pumped swing, as `AutoMovieMotionFixture.swing` documents it: half swings
 * of the simple pendulum between turning points, each pumped one an increment
 * wider.
 */
export function fixtureSwing<Link extends string>(
  props: IAutoMovieMotionFixture.ISwingProps<Link>,
): IAutoMovieMotionFixture.ISuccess<Link> | IAutoMovieMotionFixture.IFailure {
  const refused: IAutoMovieMotionFixture.IFailure | null =
    fixtureAdmission.revolute(props.entity, props.hanger, "hanger") ??
    fixtureAdmission.range(
      "length",
      props.length,
      0,
      null,
      "m",
      props.length > 0,
    ) ??
    fixtureAdmission.range(
      "start",
      props.start,
      -60,
      60,
      "degrees",
      Math.abs(props.start) < 60,
    ) ??
    fixtureAdmission.range(
      "increment",
      props.increment,
      0,
      15,
      "degrees",
      props.increment >= 0 && props.increment < 15,
    ) ??
    fixtureAdmission.range(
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
  function angle(seconds: number): number {
    if (props.halves === 0) return props.start;
    const elapsed: number = seconds - props.epoch;
    const k: number = Math.max(
      0,
      Math.min(props.halves - 1, Math.floor(elapsed / half)),
    );
    const tau: number = Math.max(0, Math.min(half, elapsed - k * half));
    const from: number = turns[k]!;
    const to: number = turns[k + 1]!;
    return (from + to) / 2 + ((from - to) / 2) * Math.cos(omega * tau);
  }
  const end: number = props.epoch + props.halves * half;
  return {
    success: true,
    plan: {
      entity: props.entity,
      from: props.epoch,
      to: end,
      pose: (seconds: number): IAutoMovieMotionPose<Link> => ({
        root: fixtureFrame.copy(props.placement),
        links: {},
        travels: { [props.hanger]: angle(seconds) } as Partial<
          Record<Link, number>
        >,
      }),
      rate: (): null => null,
      cycles:
        props.halves === 0
          ? []
          : [
              AutoMovieEngineMotionCycle.fromTime({
                name: "swing",
                start: props.epoch,
                end,
                frequency: 1 / (2 * half),
              }),
            ],
      instants: turns.slice(1).map(
        (_: number, i: number): IAutoMovieMotionEntityPlan.IInstant => ({
          name: `turn${i + 1}`,
          seconds: props.epoch + (i + 1) * half,
        }),
      ),
    },
  };
}
