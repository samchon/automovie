import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieRigSymmetry } from "@automovie/interface";

import type { IRigPairs } from "./IRigPairs";
import { describeRigPart } from "./describeRigPart";

/**
 * Sort the pairs of a symmetry by namespace and test that they exchange equal parts.
 *
 * Without `of` a pair holds in every namespace that knows both ids.
 */
export function pairRigParts(
  layout: AutoMovieGeometryRigReadingOperations.IRigLayout,
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  { parts, preferred }: IAutoMovieRigSymmetry,
): IRigPairs {
  const { names } = layout;
  const known: { readonly [Space in keyof IRigPairs]: ReadonlyMap<string, unknown> } = {
    frame: names.frames,
    coordinate: names.coordinates,
    end: names.ends,
  };
  const pairs: { readonly [Space in keyof IRigPairs]: Map<string, string> } = {
    frame: new Map(),
    coordinate: new Map(),
    end: new Map(),
  };
  const images: { readonly [Space in keyof IRigPairs]: Set<string> } = {
    frame: new Set(),
    coordinate: new Set(),
    end: new Set(),
  };
  const spaces: readonly (keyof IRigPairs)[] = ["frame", "coordinate", "end"];
  parts.forEach(({ from, to, of }, index: number): void => {
    const place: AutoMovieGeometryRigReadingOperations.ReadingPath = [...segments, "parts", index];
    const meant: readonly (keyof IRigPairs)[] = of ? [of] : spaces.filter((
      space
    ): boolean => known[space].has(from) && known[space].has(to));
    if (meant.length === 0) {
      const lost: "from" | "to" = spaces.some((space): boolean => known[space].has(from)) ? "to" : "from";
      AutoMovieGeometryRigReadingOperations.refuseName(report, [...place, lost], lost === "from" ? from : to, "a part of the same kind as the other id", []);
    }
    for (const space of meant) {
      const lost: "from" | "to" | null = known[space].has(from) === false ? "from" : known[space].has(to) === false ? "to" : null;
      if (lost !== null)
        AutoMovieGeometryRigReadingOperations.refuseName(report, [...place, lost], lost === "from" ? from : to, `a part of the kind ${space}`, known[space].keys());
      else if (
        pairs[space].has(from) || images[space].has(to)
      )
        refuse("duplicate", place, pairs[space].has(from) ? from : to, "Each part once on each side", "An earlier pair names it on this side already.", "Remove one of both pairs.");
      else {
        const [own, image] = [describeRigPart(layout, space, from), describeRigPart(layout, space, to)];
        if (own !== image)
          refuse("reference", place, to, `A part that is, as "${from}", ${own}`, `"${to}" is ${image}.`, "Pair equal parts.");
        pairs[space].set(from, to);
        images[space].add(to);
      }
    }
  });
  if (
    report.errors.every((error): boolean => error.segments[0] !== segments[0] || error.segments[1] !== segments[1])
  )
    for (const space of spaces)
      for (const [from, to] of pairs[space])
        if (pairs[space].has(to) === false)
          refuse("reference", [...segments, "parts"], to, "An image for every part that is an image", `"${from}" maps onto "${to}", but nothing says where "${to}" goes.`, `Add the pair from "${to}".`);
  preferred?.forEach((id: string, index: number): void => {
    if (spaces.every((space): boolean => pairs[space].has(id) === false))
      AutoMovieGeometryRigReadingOperations.refuseName(report, [...segments, "preferred", index], id, "a part of one of the pairs", new Set(parts.map((
        { from }
      ): string => from)));
  });
  return pairs;

  function refuse(
    kind: "reference" | "duplicate",
    place: AutoMovieGeometryRigReadingOperations.ReadingPath,
    value: string,
    expected: string,
    reason: string,
    fix: string
  ): void {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind,
      segments: place,
      value,
      expected,
      reason,
      fix,
    });
  }
}
