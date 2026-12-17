import {
  AutoMovieCoreGravity,
  AutoMovieCoreMotionCycle,
} from "@automovie/core";
import type {
  IAutoMovieConstraintError,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionTravelSwing,
} from "@automovie/interface";

import type { MovementResult } from "../MovementResult";
import { locateMovementFindings } from "../locateMovementFindings";
import { refuseMovement } from "../refuseMovement";
import type { IMovementTravel } from "./IMovementTravel";
import { prepareMovementReach } from "./prepareMovementReach";
import type { IMovementRig } from "./prepareMovementRig";

/** The greatest widening of one pumped half swing the source's model keeps, degrees. */
const INCREMENT: number = 15;

/**
 * Swing a hung seat between turning points.
 *
 * Wirkus, Rand and Ruina, "How to pump a swing" (1998, College Math. J.
 * 29:266): between turning points the seat swings as a pendulum of the small
 * angle period, and each pumped half swing widens its amplitude by a fixed
 * increment.
 *
 * @param travel The swing.
 * @param path Where the movement declares it.
 * @param rig The moved entity's joints.
 * @returns The swing with its cycle and turning cues, or the finding of a
 *   figure outside the model.
 */
export function prepareSwingTravel(
  travel: IAutoMovieMotionTravelSwing,
  path: string,
  rig: IMovementRig,
): MovementResult<IMovementTravel> {
  const { link, length, start, epoch, halves, pumps, increment, limit }: IAutoMovieMotionTravelSwing =
    travel;
  const joint = rig.joint(link, ["revolute"], `${path}.link`);
  if (!joint.success) return joint;
  const whole: boolean = Number.isInteger(halves) && Number.isInteger(pumps);
  const checks: readonly (readonly [
    field: "length" | "start" | "halves" | "pumps" | "increment",
    holds: boolean,
    feasible: IAutoMovieConstraintError["feasible"],
  ])[] = [
    ["length", length > 0, range(0, null, "m")],
    ["start", Math.abs(start) <= limit, range(-limit, limit, "deg")],
    ["halves", whole && halves >= 0, range(0, null, "half swings")],
    ["pumps", whole && pumps >= 0 && pumps <= halves, range(0, halves, "half swings")],
    ["increment", increment >= 0 && increment < INCREMENT, range(0, INCREMENT, "deg")],
  ];
  const wrong: (typeof checks)[number] | undefined = checks.find(([, holds]) => !holds);
  if (wrong !== undefined)
    return refuseMovement(
      {
        kind: "range",
        path: `${path}.${wrong[0]}`,
        value: travel[wrong[0]],
        ...(wrong[2] === undefined ? {} : { feasible: wrong[2] }),
        expected: "a figure within the pumped pendulum's model",
        reason: `The swing's ${wrong[0]} leaves the model.`,
        fix: `Give ${wrong[0]} within its range.`,
        location: rig.location,
      },
      null,
    );

  /** Seconds between turning points. */
  const half: number = Math.PI * Math.sqrt(length / AutoMovieCoreGravity.STANDARD);
  const turns: number[] = [start];
  for (let i: number = 0; i < halves; ++i) {
    const last: number = turns[i]!;
    const wide: number = Math.min(limit, Math.abs(last) + (i < pumps ? increment : 0));
    turns.push(last > 0 ? -wide : wide);
  }
  const end: number = epoch + halves * half;
  const at = (t: number): number => {
    const passed: number = (t - epoch) / half;
    if (passed <= 0) return start;
    if (passed >= halves) return turns[halves]!;
    const i: number = Math.floor(passed);
    const share: number = (1 - Math.cos(Math.PI * (passed - i))) / 2;
    return turns[i]! + (turns[i + 1]! - turns[i]!) * share;
  };
  const instants: IAutoMovieMotionEntityPlan.IInstant[] = turns
    .slice(1)
    .map((_turn, i) => ({ name: `turn${i + 1}`, time: epoch + (i + 1) * half }));
  const cycles: IAutoMovieMotionCycle[] = [];
  if (halves > 0) {
    const cycle: ReturnType<typeof AutoMovieCoreMotionCycle.prepareFromTime> =
      locateMovementFindings(
        AutoMovieCoreMotionCycle.prepareFromTime({
          name: "swing",
          start: epoch,
          end,
          frequency: 1 / (2 * half),
        }),
        path,
        rig.location,
      );
    if (!cycle.success) return cycle;
    cycles.push(cycle.value);
  }
  return {
    success: true,
    value: {
      moves: [
        {
          link,
          path,
          start: epoch,
          end,
          settled: end,
          at,
          reach: prepareMovementReach(
            at,
            epoch,
            end,
            instants.map(({ time }): number => time),
          ),
        },
      ],
      instants,
      cycles,
    },
  };
}

function range(
  minimum: number,
  maximum: number | null,
  unit: string,
): NonNullable<IAutoMovieConstraintError["feasible"]> {
  return { kind: "range", minimum, maximum, unit };
}
