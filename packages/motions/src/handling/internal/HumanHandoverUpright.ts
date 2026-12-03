import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { HumanHandover } from "./HumanHandover";

/*
 * The turn about the world's up an upright carry takes along a path
 * (`HumanHandoverUpright.prepared`): the turn chosen at instants no more than
 * `HumanHandover.STEP` apart by the tip each posture leaves, the request each
 * instant's yaw is fitted on, and the tip measure itself.
 */
export namespace HumanHandoverUpright {
  /*
   * One instant of a carry: the posture with every goal but the acting hand's
   * rotation, and that rotation at a yaw.
   */
  export interface IFrame {
    /*
     * The posture at the instant, every goal but the acting hand's.
     */
    posture: IAutoMovieMotionHumanPosture;

    /*
     * The acting hand's goal without its rotation.
     */
    goal: Omit<IAutoMovieHumanLimbGoal, "rotation">;

    /*
     * The acting hand's world rotation at a turn about the world's up.
     */
    rotation: (yaw: number) => IAutoMovieQuaternion;
  }

  /*
   * The turn of an upright carry along a path, as the namespace documents it.
   * Parameter body: The body.
   * Parameter side: The hand.
   * Parameter at: The posture at a second with the hand turned by a yaw, degrees.
   * Parameter start: The path's first second.
   * Parameter end: The path's last second.
   * Parameter ends: The turns at the two ends, degrees; a missing last end is
   * chosen as the instants between are.
   * Returns: The turn at a second, degrees.
   */
  export function ordinary(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    at: (t: number, yaw: number) => IAutoMovieMotionHumanPosture,
    start: number,
    end: number,
    ends: readonly [number, number | undefined],
  ): (t: number) => number {
    const tipped: ReturnType<typeof HumanHandover.prepareTipped> =
      HumanHandover.prepareTipped(body, side);
    return chosen(
      (t: number): ((yaw: number) => number) =>
        (yaw: number): number =>
          tipped(at(t, yaw)),
      start,
      end,
      ends,
    );
  }

  /*
   * Reuse the transport, digit shape and posture at each search time. Only the
   * acting wrist's turn changes between yaw candidates at that same time.
   */
  export function prepared(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    at: (t: number) => IFrame,
    start: number,
    end: number,
    ends: readonly [number, number | undefined],
  ): (t: number) => number {
    const tipped: ReturnType<typeof HumanHandover.prepareTipped> =
      HumanHandover.prepareTipped(body, side);
    const placed: ReturnType<typeof preparePosed> = preparePosed(side);
    return chosen(
      (t: number): ((yaw: number) => number) => {
        const frame: IFrame = at(t);
        return (yaw: number): number => tipped(placed(frame, yaw));
      },
      start,
      end,
      ends,
    );
  }

  /*
   * The posture of an instant at a yaw: the acting arm's goal with its rotation
   * there, every other goal as the frame holds it.
   * Parameter side: The acting hand.
   * Returns: From the instant and a yaw (degrees about world up), the posture.
   */
  export function preparePosed(
    side: AutoMovieHumanSide,
  ): (frame: IFrame, yaw: number) => IAutoMovieMotionHumanPosture {
    return (frame: IFrame, yaw: number): IAutoMovieMotionHumanPosture => ({
      ...frame.posture,
      limbs:
        side === "left"
          ? { ...frame.posture.limbs, leftArm: goalOf(frame, yaw) }
          : { ...frame.posture.limbs, rightArm: goalOf(frame, yaw) },
    });
  }

  /*
   * How far a reached hand rotation tips what an asked upright rotation holds:
   * the angle the reached rotation's error from the asked one turns the world's
   * up through.
   * Parameter asked: The asked world hand rotation; absent when the goal asks none.
   * Parameter reached: The reached world hand rotation.
   * Returns: Degrees; infinite when either is absent.
   */
  export function angle(
    asked: IAutoMovieQuaternion | undefined,
    reached: IAutoMovieQuaternion | undefined,
  ): number {
    if (asked === undefined || reached === undefined) return Infinity;
    const off: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.normalize(reached),
      AutoMovieEngineQuaternion.inverse(
        AutoMovieEngineQuaternion.normalize(asked),
      ),
    );
    return (
      (Math.acos(
        Math.max(
          -1,
          Math.min(
            1,
            AutoMovieEngineQuaternion.rotateVector(off, { x: 0, y: 1, z: 0 }).y,
          ),
        ),
      ) *
        180) /
      Math.PI
    );
  }
}

/*
 * The acting arm's goal with its rotation at a yaw.
 */
function goalOf(
  frame: HumanHandoverUpright.IFrame,
  yaw: number,
): IAutoMovieHumanLimbGoal {
  const { point, ...rest }: typeof frame.goal = frame.goal;
  return { point, rotation: frame.rotation(yaw), ...rest };
}

/*
 * Degrees of tip a turn costs per degree it changes from the instant before
 * (provisional: a tenth, so a change of one 15-degree step is worth 1.5 degrees
 * of tip, holding the turn steady where the tips are close).
 */
const HOLD: number = 0.1;

/*
 * Cost differences below this are ties, kept by the earlier, nearer turn:
 * degrees, far below a fit's resolution.
 */
const TIE: number = 1e-9;

/*
 * The turn at each instant no more than `STEP` apart, least tip plus `HOLD` per
 * degree of change first, interpolated between.
 */
function chosen(
  rankAt: (t: number) => (yaw: number) => number,
  start: number,
  end: number,
  ends: readonly [number, number | undefined],
): (t: number) => number {
  // The fewest instants that keep every interval within STEP; the 1e-9
  // keeps a path an exact multiple of STEP from gaining an instant to
  // floating-point rounding of the quotient.
  const count: number = Math.max(
    1,
    Math.ceil((end - start) / HumanHandover.STEP - 1e-9),
  );
  const times: number[] = [start];
  const turns: number[] = [ends[0]];
  for (let k: number = 1; k <= count; k++) {
    const time: number = start + ((end - start) * k) / count;
    times.push(time);
    if (k === count && ends[1] !== undefined) {
      turns.push(ends[1]);
      continue;
    }
    const rank: (yaw: number) => number = rankAt(time);
    const before: number = turns.at(-1)!;
    let best: number = before;
    let least: number = Infinity;
    for (const yaw of HumanHandover.YAWS) {
      // FCL's distanceRecurse_ skips a branch when its lower bound cannot
      // improve the best result. Here the tip is nonnegative, so the turn
      // penalty alone bounds this candidate before fitting the arm.
      const penalty: number = HOLD * Math.abs(yaw - before);
      if (penalty >= least - TIE) continue;
      const cost: number = rank(yaw) + penalty;
      if (cost < least - TIE) {
        least = cost;
        best = yaw;
      }
    }
    turns.push(best);
  }
  return interpolate(start, times, turns);
}

/*
 * The turn at a second: the first end's before the path, the last instant's
 * after it, linear between instants.
 */
function interpolate(
  start: number,
  times: readonly number[],
  turns: readonly number[],
): (t: number) => number {
  const first: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      times.length,
      (index: number): number => times[index]!,
    );
  return (t: number): number => {
    if (t <= start) return turns[0]!;
    const low: number = first(t);
    if (low === times.length) return turns.at(-1)!;
    return (
      turns[low - 1]! +
      ((turns[low]! - turns[low - 1]!) * (t - times[low - 1]!)) /
        (times[low]! - times[low - 1]!)
    );
  };
}
