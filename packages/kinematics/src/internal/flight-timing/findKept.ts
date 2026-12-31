import { sameInput } from "../span-recalling/sameInput";
import type { IFlightInput } from "./IFlightInput";
import type { IKeptFinding } from "./IKeptFinding";

/**
 * Find a flight that was asked with the same values, first among those of this edition and then among those of the one
 * before. One that is taken from there is added to those of this edition.
 *
 * What Physics tells names numbers of the staging in its words. A flight that has told something of this kind is the
 * same only under the same numbers.
 */
export function findKept<Kept extends IKept>(
  own: Kept[],
  before: readonly Kept[] | undefined,
  input: Kept["input"],
): Kept | undefined {
  const isSame = ({ input: one, prepared, flown }: Kept): boolean =>
    one.body === input.body &&
    sameInput(one.asked, input.asked) &&
    sameInput(one.forces, input.forces) &&
    ((sameInput(one.bodies, input.bodies) && sameInput(one.statements, input.statements)) ||
      ![...prepared, ...flown].some(({ statement }) => statement === null));
  const known: Kept | undefined = own.find(isSame);
  if (known !== undefined) return known;
  const earlier: Kept | undefined = before?.find(isSame);
  if (earlier !== undefined) own.push(earlier);
  return earlier;
}

interface IKept {
  readonly input: IFlightInput<unknown>;
  readonly prepared: readonly IKeptFinding[];
  readonly flown: readonly IKeptFinding[];
}
