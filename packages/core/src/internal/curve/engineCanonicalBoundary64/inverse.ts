import type {
  IAutoMovieCanonicalBoundary64,
  IAutoMovieCanonicalBoundaryPhase64,
} from "@automovie/interface";

import { admitBoundaryUnit } from "./admitBoundaryUnit";
import { compare } from "./compare";

export function inverse(
  forward: (local: number) => IAutoMovieCanonicalBoundaryPhase64,
  target: IAutoMovieCanonicalBoundaryPhase64,
  anchors: IAutoMovieCanonicalBoundary64.IInverseAnchors,
): number {
  if (
    anchors.length < 2 ||
    anchors[0]!.local !== 0 ||
    anchors[anchors.length - 1]!.local !== 1
  )
    throw new Error("An inverse requires complete local anchors");
  const direction: number = compare(
    anchors[anchors.length - 1]!.phase,
    anchors[0]!.phase,
  );
  if (direction === 0) throw new Error("Inverse endpoints must differ");
  let bracket: number = -1,
    authoredHit: number | undefined;
  for (let i: number = 0; i < anchors.length; ++i) {
    const anchor: (typeof anchors)[number] = anchors[i]!;
    admitBoundaryUnit(anchor.local);
    if (compare(forward(anchor.local), anchor.phase) !== 0)
      throw new Error("Inverse anchor disagrees with its forward map");
    if (
      i > 0 &&
      (anchor.local <= anchors[i - 1]!.local ||
        compare(anchor.phase, anchors[i - 1]!.phase) * direction <= 0)
    )
      throw new Error("Inverse anchors must be strictly directed");
    const relation: number = compare(target, anchor.phase) * direction;
    if (relation === 0) authoredHit = anchor.local;
    if (relation > 0) bracket = i;
  }
  if (authoredHit !== undefined) return authoredHit;
  if (bracket < 0 || bracket + 1 >= anchors.length)
    throw new Error("Inverse target is outside its anchors");
  const first: (typeof anchors)[number] = anchors[bracket]!,
    last: (typeof anchors)[number] = anchors[bracket + 1]!;
  // Nonnegative binary64 bit patterns order their values, so this bisects
  // whole bit ranges; it is not the one-step `adjacentFloat64` neighbour.
  const view: DataView = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, first.local === 0 ? 0 : first.local, false);
  let low: bigint = view.getBigUint64(0, false);
  view.setFloat64(0, last.local, false);
  let high: bigint = view.getBigUint64(0, false);
  let loPhase: IAutoMovieCanonicalBoundaryPhase64 = first.phase,
    hiPhase: IAutoMovieCanonicalBoundaryPhase64 = last.phase;
  while (high - low > 1n) {
    const middle: bigint = (low + high) >> 1n;
    view.setBigUint64(0, middle, false);
    const local: number = view.getFloat64(0, false),
      mapped: IAutoMovieCanonicalBoundaryPhase64 = forward(local);
    if (
      compare(mapped, loPhase) * direction < 0 ||
      compare(mapped, hiPhase) * direction > 0
    )
      throw new Error("Forward map reverses inside its inverse bracket");
    const relation: number = compare(mapped, target) * direction;
    if (relation === 0) return local;
    if (relation < 0) {
      low = middle;
      loPhase = mapped;
    } else {
      high = middle;
      hiPhase = mapped;
    }
  }
  view.setBigUint64(0, low, false);
  const lo: number = view.getFloat64(0, false);
  view.setBigUint64(0, high, false);
  const hi: number = view.getFloat64(0, false);
  if (lo > first.local && lo < last.local) return lo;
  if (hi > first.local && hi < last.local) return hi;
  throw new Error("Inverse has no representable interior local coordinate");
}
