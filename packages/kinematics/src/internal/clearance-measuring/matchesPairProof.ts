import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IPairLaw } from "../staging-reporting/IPairLaw";
import type { ISolidUnit } from "../staging-reporting/ISolidUnit";

/** Compare the solids and the admission rule after locating the links and statement. */
export function matchesPairProof(
  proof: AutoMovieKinematicsClearanceMeasuring.IPairProof | undefined,
  a: ISolidUnit,
  b: ISolidUnit,
  law: IPairLaw,
  resolution: number,
  reversed: boolean,
): boolean {
  return proof !== undefined &&
    proof.type === law.type &&
    (law.type !== "inside" || proof.isFirstInside === (reversed ? !law.isFirstInside : law.isFirstInside)) &&
    Object.is(proof.slack, law.slack) &&
    Object.is(proof.resolution, resolution) &&
    sameSolids(proof.a, reversed ? b.numbers : a.numbers) &&
    sameSolids(proof.b, reversed ? a.numbers : b.numbers);
}

function sameSolids(known: readonly number[], asked: readonly number[]): boolean {
  return known === asked || (known.length === asked.length &&
    known.every((solid: number, index: number): boolean => solid === asked[index]));
}
