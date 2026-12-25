import type { IAutoMovieConstructionLoft } from "@automovie/interface";

import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";
import type { IJoinedLoftSections } from "./IJoinedLoftSections";
import { hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Give the knots of all sections one common phase in `[0, 1)`.
 *
 * Joined knots share theirs: the mean, over the sections, of their share of the
 * outline's chords. The other knots divide the way between two joints by their
 * own chords. A section of one point takes no part.
 */
export function joinLoftSections(
  sections: readonly IAutoMovieConstructionLoft.ISection[],
): IJoinedLoftSections | string {
  const loops: (readonly IAutoMovieConstructionLoft.IKnot[])[] = sections
    .map((section) => section.outline)
    .filter((outline): boolean => outline.length > 1);
  const marksOf = (
    outline: readonly IAutoMovieConstructionLoft.IKnot[],
  ): number[] =>
    outline.flatMap((knot, i): number[] => (knot.mark === undefined
      ? []
      : [i]));
  const cornersOf = (
    outline: readonly IAutoMovieConstructionLoft.IKnot[],
  ): number[] =>
    outline.flatMap((knot, i): number[] => (knot.corner === true ? [i] : []));
  const marked: boolean = loops.some(
    (outline): boolean => marksOf(outline).length > 0,
  );
  const cornered: number = cornersOf(loops[0]!).length;
  const byCorners: boolean =
    !marked &&
    cornered > 0 &&
    loops.every((outline): boolean => cornersOf(outline).length === cornered);
  const marks: (string | undefined)[] = marked
    ? marksOf(loops[0]!).map((i): string | undefined => loops[0]![i]!.mark)
    : new Array<undefined>(byCorners ? cornered : 1).fill(undefined);
  if (new Set(marks).size !== marks.length && marked)
    return "a mark names one knot of a section";
  const cuts: { knots: IAutoMovieConstructionLoft.IKnot[]; joints: number[]; ways: number[] }[] = [];
  for (const outline of loops) {
    const own: number[] = marked
      ? marksOf(outline)
      : byCorners
        ? cornersOf(outline)
        : [0];
    const start: number | undefined = marked
      ? own.find((i): boolean => outline[i]!.mark === marks[0])
      : own[0];
    if (start === undefined || own.length !== marks.length)
      return "every section carries the same marks";
    const count: number = outline.length;
    const knots: IAutoMovieConstructionLoft.IKnot[] = [
      ...outline.slice(start),
      ...outline.slice(0, start),
    ];
    const joints: number[] = own
      .map((i): number => positiveModulo(i - start, count))
      .sort((a, b): number => a - b);
    if (marked && joints.some((i, k): boolean => knots[i]!.mark !== marks[k]))
      return "every section carries its marks in the same order";
    const ways: number[] = [0];
    for (let i: number = 0; i < count; i++) {
      const [a, b] = [knots[i]!.point, knots[(i + 1) % count]!.point];
      const length: number = hypotBinary64(b[0] - a[0], b[1] - a[1]);
      if (length === 0) return "neighbouring knots of an outline differ";
      ways.push(ways[i]! + length);
    }
    cuts.push({ knots, joints, ways });
  }
  const joints: number[] = marks.map(
    (_, k): number =>
      cuts.reduce(
        (sum, cut): number => sum + cut.ways[cut.joints[k]!]! / cut.ways.at(-1)!,
        0,
      ) / cuts.length,
  );
  const spread = cuts.map(({ knots, joints: at, ways }) => ({
    knots,
    phases: knots.map((_, i): number => {
      let k: number = at.length - 1;
      while (at[k]! > i) k--;
      const from: number = ways[at[k]!]!;
      const to: number = ways[at[k + 1] ?? knots.length]!;
      const next: number = joints[k + 1] ?? 1;
      return at[k] === i
        ? joints[k]!
        : joints[k]! + ((next - joints[k]!) * (ways[i]! - from)) / (to - from);
    }),
  }));
  let read: number = 0;
  return {
    joints,
    marks,
    sections: sections.map((section) =>
      section.outline.length > 1
        ? spread[read++]!
        : { knots: section.outline, phases: [0] },
    ),
  };
}
