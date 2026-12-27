import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import { AutoMovieGeometryMotionSampling } from "../../motion/interpolation/AutoMovieGeometryMotionSampling";
import type { INextTieChange } from "./INextTieChange";
import type { IRigFollow } from "./IRigFollow";
import type { ITieState } from "./ITieState";
import type { RigTie } from "./RigTie";
import { carryTies } from "./carryTies";
import { changingTie } from "./changingTie";
import { slackOf } from "./slackOf";

/**
 * Find the first second behind a begin at which a tie engages, lets go or would give back what it
 * has gained one way, and what all ties remember from there on.
 *
 * Whoever plays a movement cuts it there. The movement is read once for each picture, and the second is
 * then narrowed to the tolerance, so a tie that engages and lets go again within one picture is
 * passed over. Where a slack that goes one way turns back, the second is that of its farthest
 * place. One that turns back from the begin on contradicts its tie, and a cut would not help it.
 *
 * @param states What the ties remember at the begin of the interval.
 * @param read Values of the coordinates at a second.
 * @param allowance By how much each coordinate may miss its value and still count as there.
 * @param tolerance Seconds within which two instants are one.
 * @returns `null` where nothing changes up to the end.
 */
export function nextTieChange(
  rig: IAutoMovieResolvedRig,
  states: readonly ITieState[],
  read: (second: number) => ArrayLike<number>,
  { start, end }: IAutoMovieMotionInterval,
  allowance: ArrayLike<number>,
  tolerance: number,
): INextTieChange | null {
  const ties: readonly (RigTie | null)[] = rig.couplings.map((coupling) => {
    const tie: RigTie | null = changingTie(coupling);
    return tie?.while || tie?.oneWay ? tie : null;
  });
  if (ties.every((tie) => tie === null)) return null;
  const at = (
    second: number,
    before: readonly ITieState[],
  ): readonly ITieState[] => carryTies(rig, before, read(second), allowance);
  const switched = (
    before: readonly ITieState[],
    after: readonly ITieState[],
  ): boolean =>
    before.some(({ engaged }, index) => engaged !== after[index]!.engaged);
  /** The slack of a tie, counted along the one way that it goes. */
  const along = (tie: RigTie, second: number): number =>
    (tie.oneWay?.sign ?? 1) * slackOf(rig, tie, read(second)).value;

  const steps: number = Math.ceil(
    (end - start) / AutoMovieGeometryMotionSampling.FRAME_STEP,
  );
  /** The step at which each slack was farthest, with that place. */
  const farthest: IPlace[] = ties.map((tie) => ({
    step: 0,
    place: tie === null ? 0 : along(tie, start),
  }));
  let known: readonly ITieState[] = states;
  for (let step: number = 1; step <= steps; ++step) {
    const second: number = secondOf(step);
    const now: readonly ITieState[] = at(second, known);
    if (switched(known, now)) {
      let [low, high]: [number, number] = [secondOf(step - 1), second];
      while (high - low > tolerance) {
        const middle: number = (low + high) / 2;
        if (middle <= low || middle >= high) break;
        if (switched(known, at(middle, known))) high = middle;
        else low = middle;
      }
      return { second: high, states: at(high, known) };
    }
    known = now;
    for (const [index, tie] of ties.entries()) {
      if (!tie?.oneWay) continue;
      const place: number = along(tie, second);
      if (place >= farthest[index]!.place) farthest[index] = { step, place };
      else if (
        farthest[index]!.step > 0 &&
        fallsBack(tie, tie.oneWay.sign, now[index]!, second)
      ) {
        const turn: number = findTurn(tie, farthest[index]!.step);
        return { second: turn, states: at(turn, known) };
      }
    }
  }
  return null;

  function secondOf(step: number): number {
    return step === steps
      ? end
      : start + step * AutoMovieGeometryMotionSampling.FRAME_STEP;
  }

  /** The second at which a slack is farthest on its way, beside the step that was the farthest. */
  function findTurn(tie: RigTie, step: number): number {
    let [low, high]: [number, number] = [
      secondOf(step - 1),
      secondOf(step + 1),
    ];
    while (high - low > tolerance) {
      const third: number = (high - low) / 3;
      const [one, other]: readonly [number, number] = [
        low + third,
        high - third,
      ];
      if (one <= low || other >= high) break;
      if (along(tie, one) < along(tie, other)) low = one;
      else high = other;
    }
    return high;
  }

  /** Whether a slack lies behind the place at which it is caught, by more than its coordinates may miss. */
  function fallsBack(
    tie: RigTie,
    sign: number,
    { engaged, at: begin, caught }: ITieState,
    second: number,
  ): boolean {
    if (!engaged || caught === null) return false;
    const { value, slopes }: IRigFollow = slackOf(rig, tie, read(second));
    const miss: number = slopes.reduce(
      (all, { leader, falling, growing }) =>
        all +
        Math.max(Math.abs(falling), Math.abs(growing)) * allowance[leader]!,
      0,
    );
    return sign * (value - begin - caught) < -miss;
  }
}

/** A step with the place of a slack at it. */
interface IPlace {
  /** Number of the step. */
  readonly step: number;

  /** The slack, counted along the way that it goes. */
  readonly place: number;
}
