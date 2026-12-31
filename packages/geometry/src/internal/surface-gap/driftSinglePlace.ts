import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ISurfaceDriftMap } from "./ISurfaceDriftMap";
import type { ISurfaceForm } from "./ISurfaceForm";
import { SURFACE_DRIFT_ANGLE } from "./SURFACE_DRIFT_ANGLE";
import { SURFACE_DRIFT_MOTION } from "./SURFACE_DRIFT_MOTION";
import type { SurfaceDriftRow } from "./SurfaceDriftRow";
import { bendDriftRows } from "./bendDriftRows";
import { mixDriftRows } from "./mixDriftRows";

type Pair = readonly [SurfaceDriftRow, SurfaceDriftRow];

/**
 * Tell how a single place of touch follows a motion.
 *
 * With the bends `W` of both surfaces, the gap `d`, the speed `v` of B's material at the place and `q = ω × n`,
 * the normal turns at the rate `t` that keeps the gap square to both surfaces:
 * `(W_A + W_B + d) t = v + W_B q` in the plane (Montana 1988). The normal stays square to an edge or a
 * face of A, and one of B leads it by `q`. The place then moves over A by `W_A t`, or along the edge or
 * the face so that both places stay opposite.
 *
 * @reference [D. J. Montana, The Kinematics of Contact and Grasp, Int. J. Robot. Res. 7(3):17-32 (1988)](https://doi.org/10.1177/027836498800700302): the velocity of the contact from the curvature of both surfaces
 * @returns The rates, `ridge` where the surfaces share more than the place or end there, and
 *   `normal` where the direction is not determined.
 */
export function driftSinglePlace(
  a: ISurfaceForm,
  b: ISurfaceForm,
  gap: number,
): ISurfaceDriftMap | "ridge" | "normal" {
  if (a.type === "none" || b.type === "none") return "normal";
  if (a.type === "ridge" || b.type === "ridge" || lies(a) + lies(b) > 2) return "ridge";
  const { speed, lean, still } = SURFACE_DRIFT_MOTION;
  const uu: number = a.bend.uu + b.bend.uu + gap, uv: number = a.bend.uv + b.bend.uv, vv: number = a.bend.vv + b.bend.vv + gap;
  const size: number = a.bend.uu + a.bend.vv + b.bend.uu + b.bend.vv + Math.abs(gap);
  // The speed of B's place while the normal keeps its direction.
  const [ownU, ownV]: Pair = bendDriftRows(b.bend, lean);
  const pushU: SurfaceDriftRow = mixDriftRows([1, speed[0]], [1, ownU]), pushV: SurfaceDriftRow = mixDriftRows([1, speed[1]], [1, ownV]);

  let turn: Pair;
  /** Least change of the offset between both places with the normal, where that fixes the normal. */
  let least: number = Infinity;
  let sine: number = 1;
  const [eu, ev] = a.direction, [fu, fv] = b.direction;
  if (a.type === "flat") turn = still;
  else if (b.type === "flat") turn = lean;
  else if (a.type === "edge" && b.type === "edge") {
    // Square to A's edge, and `q` less that is square to B's.
    sine = eu * fv - ev * fu;
    if (Math.abs(sine) <= SURFACE_DRIFT_ANGLE) return "ridge";
    const rate: SurfaceDriftRow = mixDriftRows([fu / sine, lean[0]], [fv / sine, lean[1]]);
    turn = [mixDriftRows([-ev, rate]), mixDriftRows([eu, rate])];
  } else if (a.type === "edge") {
    least = bendAlong(-ev, eu);
    if (least <= 0) return "normal";
    const rate: SurfaceDriftRow = mixDriftRows([-ev / least, pushU], [eu / least, pushV]);
    turn = [mixDriftRows([-ev, rate]), mixDriftRows([eu, rate])];
  } else if (b.type === "edge") {
    least = bendAlong(-fv, fu);
    if (least <= 0) return "normal";
    const [heldU, heldV]: Pair = bendDriftRows(a.bend, lean);
    const rate: SurfaceDriftRow = mixDriftRows(
      [-fv / least, heldU], [-fv * gap / least, lean[0]], [fv / least, speed[0]],
      [fu / least, heldV], [fu * gap / least, lean[1]], [-fu / least, speed[1]],
    );
    turn = [mixDriftRows([1, lean[0]], [fv, rate]), mixDriftRows([1, lean[1]], [-fu, rate])];
  } else {
    least = (uu + vv) / 2 - hypotBinary64((uu - vv) / 2, uv);
    const most: number = (uu + vv) / 2 + hypotBinary64((uu - vv) / 2, uv);
    if (least <= 0) return "normal";
    // The product of both could leave the range of binary64 where each of them does not.
    const cross: number = -uv / most / least;
    turn = [
      mixDriftRows([vv / most / least, pushU], [cross, pushV]),
      mixDriftRows([uu / most / least, pushV], [cross, pushU]),
    ];
  }

  let place: Pair = bendDriftRows(a.bend, turn);
  if (a.type !== "corner") {
    const [backU, backV]: Pair = bendDriftRows(b.bend, turn);
    const farU: SurfaceDriftRow = mixDriftRows([1, pushU], [-1, backU], [-gap, turn[0]]);
    const farV: SurfaceDriftRow = mixDriftRows([1, pushV], [-1, backV], [-gap, turn[1]]);
    if (b.type === "corner") place = [farU, farV];
    else {
      // Both edges slide along themselves until they cross again.
      const slide: SurfaceDriftRow = mixDriftRows(
        [fv / sine, farU], [-fv / sine, place[0]], [-fu / sine, farV], [fu / sine, place[1]],
      );
      place = [mixDriftRows([1, place[0]], [eu, slide]), mixDriftRows([1, place[1]], [ev, slide])];
    }
  }

  // Newton's rule reads the error of the normal from the offset that both places still have.
  const miss: number = hypotBinary64(a.offset[0] - b.offset[0], a.offset[1] - b.offset[1]);
  const doubt: number = a.tilt + b.tilt + 2 * miss / least + 32 * Number.EPSILON;
  if (doubt > Math.min(a.lean, b.lean) / 2) return "normal";
  const sway: number = (a.sway + b.sway) * doubt;
  if (sway > least / 2) return "normal";
  // Each rate is at most `(|v| + size |ω|)` times the first two factors. Changing the bends by `sway`, the axes by
  // `doubt` and their quotients changes it by that times the last one, with a factor of 5 for the solve and of 4 for the axes.
  const share: number = doubt + (sway > 0 ? sway / Math.min(least, size) : 0);
  const error: number = 16 * Math.max(1, size / least) * share / Math.abs(sine * sine * sine);
  if (error > 1 / 4) return "normal";
  return { forms: [a, b], place, turn, middle: [0, 0], extents: [], crossed: false, doubt, error, size };

  function bendAlong(du: number, dv: number): number {
    return du * du * uu + 2 * du * dv * uv + dv * dv * vv;
  }
}

/** Directions in which the surface goes on in the plane. */
function lies({ type }: ISurfaceForm): number {
  return type === "flat" ? 2 : type === "edge" ? 1 : 0;
}
