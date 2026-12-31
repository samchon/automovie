import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ISurfaceDriftMap } from "./ISurfaceDriftMap";
import type { ISurfaceFeature } from "./ISurfaceFeature";
import type { ISurfaceForm } from "./ISurfaceForm";
import type { ISurfaceLinePart } from "./ISurfaceLinePart";
import { SURFACE_DRIFT_MOTION } from "./SURFACE_DRIFT_MOTION";
import type { SurfaceDriftRow } from "./SurfaceDriftRow";
import { bendDriftRows } from "./bendDriftRows";
import { meetSharedLine } from "./meetSharedLine";
import { mixDriftRows } from "./mixDriftRows";
import { spanSurfaceTouch } from "./spanSurfaceTouch";

type Pair = readonly [SurfaceDriftRow, SurfaceDriftRow];

/**
 * Tell how the middle of the length that two surfaces share follows a motion that keeps it.
 *
 * An edge on a face keeps the normal of the face, and its supporting line moves with its own surface and by its bend. Two edges
 * alongside each other turn the normal across them alone. The ends of the length belong to the edge or to a border of the face, so
 * the middle moves by `(∫ ẋ ds + Σ ± x ṡ) / length`, where `ẋ` is the speed of the line across itself, `ṡ` that of
 * an end along it, and `x` starts at the middle.
 *
 * @param gap Metres between both surfaces.
 * @param close Metres within which two borders lie on each other.
 * @param near Metres within which two edges alongside each other are one line.
 * @returns The rates, `null` where no length is shared, `ridge` where they differ from one side to the other, and `normal`
 *   where the direction is not determined.
 */
export function driftSharedLine(
  a: readonly ISurfaceFeature[],
  b: readonly ISurfaceFeature[],
  gap: number,
  close: number,
  near: number,
): ISurfaceDriftMap | "ridge" | "normal" | null {
  const parts: IPart[] = [];
  for (const one of a)
    for (const two of b) {
      if (one.points.length < 4 || two.points.length < 4 || apart(one, two)) continue;
      if (one.points.length > 4 && two.points.length > 4) {
        // Two faces without a common area can still lie along each other.
        if (touches(one, two) || touches(two, one)) return "ridge";
        continue;
      }
      const flips: boolean = one.points.length > 4;
      const part: ISurfaceLinePart | "ridge" | null = flips
        ? meetSharedLine(two, b, one, a, close, near)
        : meetSharedLine(one, a, two, b, close, near);
      if (part === null) continue;
      if (part === "ridge") return "ridge";
      parts.push({ part, one, two, kind: flips ? "over" : two.points.length > 4 ? "under" : "both" });
    }
  const [head] = parts;
  if (!head) return null;
  if (parts.some(({ kind }) => kind !== head.kind)) return "ridge";
  const { kind } = head;

  let length: number = 0, mu: number = 0, mv: number = 0, least: number = 1;
  for (const { part: { direction, from, length: own, ends } } of parts) {
    length += own;
    mu += own * (from[0] + own / 2 * direction[0]);
    mv += own * (from[1] + own / 2 * direction[1]);
    least = Math.min(least, ends[0].sine, ends[1].sine);
  }
  const u: number = mu / length, v: number = mv / length;

  const { speed, lean, spin, still } = SURFACE_DRIFT_MOTION;
  const [eu, ev] = head.part.direction;
  const bends = {
    uu: head.one.bend.uu + head.two.bend.uu + gap,
    uv: head.one.bend.uv + head.two.bend.uv,
    vv: head.one.bend.vv + head.two.bend.vv + gap,
  };
  const across: number = ev * ev * bends.uu - 2 * eu * ev * bends.uv + eu * eu * bends.vv;
  let turn: Pair = kind === "over" ? still : lean;
  let share: number = 1;
  if (kind === "both") {
    // One normal has to serve all parts, so they lie on one line and bend alike.
    if (
      parts.some(({ part: { from }, one, two }) =>
        Math.abs((from[0] - head.part.from[0]) * ev - (from[1] - head.part.from[1]) * eu) > near ||
        differs(one, head.one) || differs(two, head.two))
    )
      return "ridge";
    if (across <= 0) return "normal";
    const [ownU, ownV]: Pair = bendDriftRows(head.two.bend, lean);
    const rate: SurfaceDriftRow = mixDriftRows(
      [-ev / across, speed[0]], [-ev / across, ownU], [eu / across, speed[1]], [eu / across, ownV],
    );
    turn = [mixDriftRows([-ev, rate]), mixDriftRows([eu, rate])];
  }

  let sumU: SurfaceDriftRow = still[0], sumV: SurfaceDriftRow = still[1];
  let size: number = 0, doubt: number = Infinity, sway: number = 0, steady: number = 1;
  for (const { part, one, two } of parts) {
    const [du, dv] = part.direction;
    /** Speed of the supporting line at a place, seen from A. */
    const lineAt = (x: number, y: number): Pair => kind === "over" ? moveB(two, lean, x, y) : bendDriftRows(one.bend, turn);
    /** Its share across the line. */
    const acrossAt = (x: number, y: number): SurfaceDriftRow => {
      const [alongU, alongV]: Pair = lineAt(x, y);
      return mixDriftRows([-dv, alongU], [du, alongV]);
    };
    const fromU: number = part.from[0] - u, fromV: number = part.from[1] - v;
    const middle: SurfaceDriftRow = acrossAt(fromU + part.length / 2 * du, fromV + part.length / 2 * dv);
    sumU = mixDriftRows([1, sumU], [-dv * part.length, middle]);
    sumV = mixDriftRows([1, sumV], [du * part.length, middle]);
    for (const [sign, end, x, y] of [
      [-1, part.ends[0], fromU, fromV],
      [1, part.ends[1], fromU + part.length * du, fromV + part.length * dv],
    ] as const) {
      if (end.type === "none") continue;
      let slide: SurfaceDriftRow;
      if (end.type === "line") {
        const [alongU, alongV]: Pair = lineAt(x, y);
        slide = mixDriftRows([du, alongU], [dv, alongV]);
      } else if (kind === "both") {
        const [alongU, alongV]: Pair = moveB(
          two,
          [mixDriftRows([1, lean[0]], [-1, turn[0]]), mixDriftRows([1, lean[1]], [-1, turn[1]])],
          x,
          y,
        );
        slide = mixDriftRows([du, alongU], [dv, alongV]);
      } else {
        // The end stays on the border of the face, which rests on A or moves with B.
        const { gu, gv } = end;
        const rate: number = gu * du + gv * dv;
        const own: SurfaceDriftRow = acrossAt(x, y);
        const [wallU, wallV]: Pair = kind === "over" ? still : moveB(null, lean, x, y);
        slide = mixDriftRows([gu / rate, wallU], [gv / rate, wallV], [(gu * dv - gv * du) / rate, own]);
      }
      sumU = mixDriftRows([1, sumU], [sign * x, slide]);
      sumV = mixDriftRows([1, sumV], [sign * y, slide]);
    }
    const own: number = one.bend.uu + one.bend.vv + two.bend.uu + two.bend.vv;
    size = Math.max(size, own + Math.abs(gap));
    sway = Math.max(sway, one.sway + two.sway);
    steady = Math.min(steady, one.lean, two.lean);
    // A face alone settles the normal of all parts on it. Two edges settle it along them, and the solve across.
    doubt = Math.min(doubt, kind === "under" ? two.tilt : kind === "over" ? one.tilt : one.tilt + two.tilt);
  }
  if (kind === "both") {
    const one: Float64Array = head.one.points, two: Float64Array = head.two.points;
    doubt += 2 * Math.abs((two[0]! - one[0]!) * ev - (two[1]! - one[1]!) * eu) / across;
    share = Math.max(1, size / across);
  }
  doubt += 32 * Number.EPSILON;
  if (doubt > steady / 2) return "normal";
  const change: number = sway * doubt;
  if (kind === "both" && change > across / 2) return "normal";
  const slack: number = change > 0 ? change / (kind === "both" ? Math.min(across, size) : size) : 0;
  const error: number = 16 * share / (least * least) * (doubt + slack + close * parts.length / length);
  if (error > 1 / 4) return "normal";

  const extents = spanSurfaceTouch(
    parts.flatMap(({ part: { from, direction, length: own } }) =>
      [from[0], from[1], from[0] + own * direction[0], from[1] + own * direction[1]]),
    u,
    v,
    close,
  );
  const formOf = (feature: ISurfaceFeature): ISurfaceForm => feature.points.length > 4
    ? { type: "flat", direction: [0, 0], offset: [0, 0], bend: { uu: 0, uv: 0, vv: 0 }, lean: 1, sway: 0, tilt: feature.tilt }
    : { type: "edge", direction: [eu, ev], offset: [0, 0], bend: feature.bend, lean: feature.lean, sway: feature.sway, tilt: feature.tilt };
  return {
    forms: [formOf(head.one), formOf(head.two)],
    place: [mixDriftRows([1 / length, sumU]), mixDriftRows([1 / length, sumV])],
    turn,
    middle: [u, v],
    extents,
    crossed: kind === "both",
    doubt,
    error,
    size: size + (extents.length === 0 ? 0 : hypotBinary64(extents[0]![0], extents[0]![1])),
  };

  /**
   * Speed of a place that moves with B, or with a supporting place of it.
   *
   * @param feature Whose bend leads the place, or `null` for the material itself.
   * @param turns Rate of the normal against B.
   */
  function moveB(feature: ISurfaceFeature | null, turns: Pair, x: number, y: number): Pair {
    const [bentU, bentV]: Pair = feature === null ? still : bendDriftRows(feature.bend, turns);
    return [
      mixDriftRows([1, speed[0]], [-y, spin], [1, bentU]),
      mixDriftRows([1, speed[1]], [x, spin], [1, bentV]),
    ];
  }

  /** Whether some border of a face runs inside or along the other face for a length. */
  function touches(one: ISurfaceFeature, two: ISurfaceFeature): boolean {
    const { points } = one;
    for (let i: number = 0; i < points.length; i += 2) {
      const j: number = i + 2 < points.length ? i + 2 : 0;
      let from: number = 0, to: number = 1;
      const pu: number = points[i]!, pv: number = points[i + 1]!;
      const du: number = points[j]! - pu, dv: number = points[j + 1]! - pv;
      for (let k: number = 0; k < two.points.length; k += 2) {
        const n: number = k + 2 < two.points.length ? k + 2 : 0;
        const fu: number = two.points[n]! - two.points[k]!, fv: number = two.points[n + 1]! - two.points[k + 1]!;
        const inside: number = fu * (pv - two.points[k + 1]!) - fv * (pu - two.points[k]!) + close * hypotBinary64(fu, fv);
        const rate: number = fu * dv - fv * du;
        if (rate > 0) from = Math.max(from, -inside / rate);
        else if (rate < 0) to = Math.min(to, -inside / rate);
        else if (inside < 0) to = -1;
      }
      // Faces that only meet at corners leave no more than the tolerance at a flat angle.
      if ((to - from) * hypotBinary64(du, dv) > 64 * close) return true;
    }
    return false;
  }
  function apart({ box: one }: ISurfaceFeature, { box: two }: ISurfaceFeature): boolean {
    return one[0] > two[2] + near || two[0] > one[2] + near || one[1] > two[3] + near || two[1] > one[3] + near;
  }
}

/** One shared length with the feature of A and that of B. */
interface IPart {
  readonly part: ISurfaceLinePart;
  readonly one: ISurfaceFeature;
  readonly two: ISurfaceFeature;
  /** An edge of A on a face of B, an edge of B on a face of A, or an edge of each. */
  readonly kind: "under" | "over" | "both";
}

function differs({ bend: one }: ISurfaceFeature, { bend: two }: ISurfaceFeature): boolean {
  return one.uu !== two.uu || one.uv !== two.uv || one.vv !== two.vv;
}
