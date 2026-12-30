import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** Resolve contact indices without imposing a map on carriers or coordinates. */
export function readRigRestPairs(
  { rig, names }: Reading.IRigLayout,
  report: Reading.IReadingReport,
): readonly IAutoMovieResolvedRig.IRestPair[] {
  const pairs: IAutoMovieResolvedRig.IRestPair[] = [];
  const known: Map<number, Set<number>> = new Map();
  let alternatives: readonly string[] | undefined;
  for (const [index, pair] of (rig.restPairs ?? []).entries()) {
    const segments: Reading.ReadingPath = ["restPairs", index];
    const from: number | undefined = site(pair.from, [...segments, "from"]);
    const to: number | undefined = site(pair.to, [...segments, "to"]);
    if (from === undefined || to === undefined) continue;
    if (from === to) {
      Reading.addFinding(report, {
        kind: "range", segments: [...segments, "to"], value: pair.to,
        expected: "A different contact site", reason: "A site cannot be paired with itself.",
        fix: "Name the other contact site or omit this pair.",
      });
      continue;
    }
    if (known.get(from)?.has(to) || known.get(to)?.has(from)) {
      Reading.addFinding(report, {
        kind: "duplicate", segments, value: pair.to, expected: "Each contact pair once",
        reason: "An earlier pair already names these two sites.", fix: "Omit the repeated pair.",
      });
      continue;
    }
    if (!known.has(from)) known.set(from, new Set());
    known.get(from)!.add(to);
    pairs.push({ from, to });
  }
  return pairs;

  function site(id: string, at: Reading.ReadingPath): number | undefined {
    const frame = names.frames.get(id);
    if (frame?.kind === "site") return frame.index;
    alternatives ??= (rig.sites ?? []).map((entry) => entry.id);
    Reading.refuseName(report, at, id, "a contact site", alternatives);
    return undefined;
  }
}
