import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import { AutoMovieGeometryMotionSampling } from "../../motion/interpolation/AutoMovieGeometryMotionSampling";
import { bracketedMinimum } from "../numeric-search/bracketedSearch/bracketedMinimum";
import { searchBracketedCrossing } from "../numeric-search/bracketedSearch/searchBracketedCrossing";
import type { INextTieChange } from "./INextTieChange";
import type { IRigFollow } from "./IRigFollow";
import type { ITieMovement } from "./ITieMovement";
import type { ITieState } from "./ITieState";
import type { RigTie } from "./RigTie";
import { carryChangingTies } from "./carryChangingTies";
import { changingTie } from "./changingTie";
import { slackOf } from "./slackOf";
import { slackValue } from "./slackValue";
import { tieCoordinates } from "./tieCoordinates";
import { tieMargin } from "./tieMargin";

/**
 * Find the first second behind a begin at which a tie engages, lets go or would give back what it
 * has gained one way, and what all ties remember from there on.
 *
 * Whoever plays a movement cuts it there. A tie changes only with the coordinates that it reads,
 * so no other one is read, and none at all where these stand still. They are read once for each
 * picture, and the second is then narrowed to the tolerance, so a tie that engages and lets go
 * again within one picture is passed over. The search aims at the bound that a condition crosses.
 * Where a slack that goes one way turns back, the second is that of its farthest place. One that
 * turns back from the begin on contradicts its tie, and a cut would not help it.
 *
 * @param states What the ties remember at the begin of the interval.
 * @param allowance By how much each coordinate may miss its value and still count as there.
 * @param tolerance Seconds within which two instants are one.
 * @returns `null` where nothing changes up to the end.
 */
export function nextTieChange(
  rig: IAutoMovieResolvedRig,
  states: readonly ITieState[],
  movement: ITieMovement,
  { start, end }: IAutoMovieMotionInterval,
  allowance: ArrayLike<number>,
  tolerance: number,
): INextTieChange | null {
  const ties: readonly (RigTie | null)[] = rig.couplings.map(changingTie);
  const moving: IMovingTie[] = [];
  for (const [index, tie] of ties.entries())
    if (tie && (tie.while || tie.oneWay) && tieCoordinates(tie).some((one) => movement.moves(one)))
      moving.push({ index, tie, step: 0, place: 0 });
  if (moving.length === 0) return null;
  // One that is not engaged gains nothing until it is, and that ends the search.
  const ratchets: readonly IMovingTie[] = moving.filter(
    ({ tie, index }) => tie.oneWay && states[index]!.engaged,
  );

  // What the ties that stand still read is wanted for their states alone, and is read once.
  const values: Float64Array = new Float64Array(rig.coordinates.length);
  const varying: number[] = [];
  for (const one of new Set(ties.flatMap((tie) => (tie ? tieCoordinates(tie) : []))))
    if (movement.moves(one)) varying.push(one);
    else values[one] = movement.read(one, start);
  const go = (second: number): void => {
    for (const one of varying) values[one] = movement.read(one, second);
  };
  /** The slack of a tie, counted along the one way that it goes. */
  const along = (tie: RigTie): number =>
    (tie.oneWay?.sign ?? 1) * slackValue(rig, tie, values);
  /** The slack of each engaged tie where the states were carried last. */
  const slacks: Float64Array = new Float64Array(ties.length);
  const carry = (before: readonly ITieState[]): readonly ITieState[] =>
    carryChangingTies(ties, before, values, allowance, (tie, index) =>
      (slacks[index] = slackValue(rig, tie, values)));

  let known: readonly ITieState[] = states;
  /** How far the ties are from another state than the known one, below 0 where one has it. */
  const room = (): number => {
    let least: number = Infinity;
    for (const { tie, index } of moving) {
      const margin: number = tieMargin(tie, values, allowance);
      const left: number = known[index]!.engaged
        ? margin
        : margin === 0
          ? -Number.MIN_VALUE
          : -margin;
      least = Math.min(least, left);
    }
    return least;
  };

  const steps: number = Math.ceil(
    (end - start) / AutoMovieGeometryMotionSampling.FRAME_STEP,
  );
  go(start);
  let last: number = room();
  for (const one of ratchets) one.place = along(one.tie);
  for (let step: number = 1; step <= steps; ++step) {
    const second: number = secondOf(step);
    go(second);
    const left: number = room();
    if (left < 0) return change(crossing(step, last, left));
    last = left;
    known = carry(known);
    for (const one of ratchets) {
      const place: number = (one.tie.oneWay?.sign ?? 1) * slacks[one.index]!;
      if (place >= one.place) [one.step, one.place] = [step, place];
      else if (one.step > 0 && fallsBack(one.tie, known[one.index]!))
        return change(findTurn(one));
    }
  }
  return null;

  function secondOf(step: number): number {
    return step === steps
      ? end
      : start + step * AutoMovieGeometryMotionSampling.FRAME_STEP;
  }

  function change(second: number): INextTieChange {
    go(second);
    return { second, states: carry(known) };
  }

  /** The first second, to the tolerance, at which a tie has changed within a step. */
  function crossing(step: number, before: number, after: number): number {
    const high: number = secondOf(step);
    const found = searchBracketedCrossing<never>({
      f: (second) => {
        go(second);
        return { success: true, value: room() };
      },
      low: secondOf(step - 1),
      high,
      known: { low: before, high: after },
      past: (left) => left < 0,
      tolerance,
    });
    return found.success ? found.value.high : high;
  }

  /** The second at which a slack is farthest on its way, beside the step that was the farthest. */
  function findTurn({ tie, step }: IMovingTie): number {
    return bracketedMinimum(
      (second) => {
        go(second);
        return -along(tie);
      },
      secondOf(step - 1),
      secondOf(step + 1),
      tolerance / 2,
    ).at;
  }

  /** Whether a slack lies behind the place at which it is caught, by more than its coordinates may miss. */
  function fallsBack(
    tie: RigTie,
    { engaged, at: begin, caught }: ITieState,
  ): boolean {
    if (!engaged || caught === null) return false;
    const { value, slopes }: IRigFollow = slackOf(rig, tie, values);
    const miss: number = slopes.reduce(
      (all, { leader, falling, growing }) =>
        all +
        Math.max(Math.abs(falling), Math.abs(growing)) * allowance[leader]!,
      0,
    );
    return (tie.oneWay?.sign ?? 1) * (value - begin - caught) < -miss;
  }
}

/** A tie whose coordinates move, with the step at which its slack was farthest and that place. */
interface IMovingTie {
  readonly tie: RigTie;

  /** Number of its coupling. */
  readonly index: number;

  /** Number of the step. */
  step: number;

  /** The slack, counted along the way that it goes. */
  place: number;
}
