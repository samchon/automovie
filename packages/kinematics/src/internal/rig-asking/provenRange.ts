import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { AutoMovieKinematicsRigAsking } from "../../services/AutoMovieKinematicsRigAsking";
import type { IRelationFinding } from "./IRelationFinding";

/**
 * Find the values of the one coordinate that counts, around its rest value, for which
 * all pairs of a relation are proven.
 *
 * A pair that is clear over whole turns is clear at every turn, so it narrows nothing.
 *
 * @returns `null` when none or several coordinates count, when a pair was not tested, or
 *   when the rest value is not in the proven part.
 */
export function provenRange(
  rig: IAutoMovieResolvedRig,
  findings: readonly IRelationFinding[],
): AutoMovieKinematicsRigAsking.IWithin | null {
  const parameters: ReadonlySet<number> = new Set(
    findings.flatMap(({ box }) => (box === null ? [] : box.parameters)),
  );
  if (parameters.size !== 1) return null;
  const [coordinate] = [...parameters] as [number];
  const { rest } = rig.coordinates[coordinate]!;
  let [widest, narrowest]: [readonly [number, number], readonly [number, number]] = [
    [rest, rest],
    [-Infinity, Infinity],
  ];
  for (const { box, answer } of findings) {
    if (box === null || answer === null) return null;
    // Without a parameter of its own a pair holds everywhere or nowhere.
    if (box.parameters.length === 0 && answer.type !== "clear") return null;
    if (box.parameters.length === 0) continue;
    const { from, to } = box.domain[0]!;
    if (rest < from || rest > to) return null;
    widest = [Math.min(widest[0], from), Math.max(widest[1], to)];
    if (answer.type === "clear") continue;
    if (answer.spans.length === 0) return null;
    let [least, most]: [number, number] = [from, to];
    for (const span of answer.spans) {
      if (span.from[0]! <= rest && span.to[0]! >= rest) return null;
      if (span.to[0]! < rest) least = Math.max(least, span.to[0]!);
      else most = Math.min(most, span.from[0]!);
    }
    narrowest = [Math.max(narrowest[0], least), Math.min(narrowest[1], most)];
  }
  return {
    coordinate,
    range: {
      least: Math.max(widest[0], narrowest[0]),
      most: Math.min(widest[1], narrowest[1]),
    },
  };
}
