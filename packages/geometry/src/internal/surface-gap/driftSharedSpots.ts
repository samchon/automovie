import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ISurfaceDriftMap } from "./ISurfaceDriftMap";
import type { ISurfaceFeature } from "./ISurfaceFeature";
import type { ISurfaceForm } from "./ISurfaceForm";
import { SURFACE_DRIFT_MOTION } from "./SURFACE_DRIFT_MOTION";
import type { SurfaceDriftRow } from "./SurfaceDriftRow";
import { bendDriftRows } from "./bendDriftRows";
import { formSurface } from "./formSurface";
import { mixDriftRows } from "./mixDriftRows";
import { spanSurfaceTouch } from "./spanSurfaceTouch";

/**
 * Tell how the middle of separate places follows a motion that keeps them, where one surface stands on
 * corners on a flat part of the other one.
 *
 * @param close Metres that count as no extent.
 * @param near Metres within which two corners are one place.
 * @returns The rates, `null` where no corner stands on the other surface, `ridge` where one stands on its border or where both have
 *   corners there, and `normal` where rounding leaves the rates open.
 */
export function driftSharedSpots(
  a: readonly ISurfaceFeature[],
  b: readonly ISurfaceFeature[],
  close: number,
  near: number,
): ISurfaceDriftMap | "ridge" | "normal" | null {
  const under: ISpots | "ridge" = listSpots(a, b);
  const over: ISpots | "ridge" = listSpots(b, a);
  if (under === "ridge" || over === "ridge" || (under.places.length > 0 && over.places.length > 0)) return "ridge";
  const { places, tilt } = under.places.length > 0 ? under : over;
  const [first] = places;
  if (!first) return null;

  const { speed, lean, still } = SURFACE_DRIFT_MOTION;
  const share: number = 1 / places.length;
  const u: number = places.reduce((sum, spot) => sum + share * spot.u, 0);
  const v: number = places.reduce((sum, spot) => sum + share * spot.v, 0);
  // A turn about the normal moves the corners around their middle, which cancels out in the mean.
  let [placeU, placeV]: [SurfaceDriftRow, SurfaceDriftRow] = places === over.places
    ? [speed[0], speed[1]]
    : [still[0], still[1]];
  let size: number = 0, sway: number = 0, steady: number = 1;
  for (const { form } of places) {
    const [bentU, bentV] = bendDriftRows(form.bend, lean);
    placeU = mixDriftRows([1, placeU], [share, bentU]);
    placeV = mixDriftRows([1, placeV], [share, bentV]);
    size = Math.max(size, form.bend.uu + form.bend.vv);
    sway = Math.max(sway, form.sway);
    steady = Math.min(steady, form.lean);
  }
  const doubt: number = tilt + 32 * Number.EPSILON;
  if (doubt > steady / 2) return "normal";
  const error: number = 16 * (doubt + (sway > 0 ? sway * doubt / size : 0));
  if (error > 1 / 4) return "normal";
  const extents = spanSurfaceTouch(places.flatMap(({ u: x, v: y }) => [x, y]), u, v, close);
  const flat: ISurfaceForm = {
    type: "flat",
    direction: [0, 0],
    offset: [0, 0],
    bend: { uu: 0, uv: 0, vv: 0 },
    lean: 1,
    sway: 0,
    tilt,
  };
  return {
    forms: places === over.places ? [flat, first.form] : [first.form, flat],
    place: [placeU, placeV],
    turn: places === over.places ? still : lean,
    middle: [u, v],
    extents,
    crossed: false,
    doubt,
    error,
    size: size + (extents.length === 0 ? 0 : hypotBinary64(extents[0]![0], extents[0]![1])),
  };

  /** The corners of one surface that stand on the other one, each place once. */
  function listSpots(own: readonly ISurfaceFeature[], other: readonly ISurfaceFeature[]): ISpots | "ridge" {
    const found: ISpot[] = [];
    let least: number = Infinity;
    for (const { points } of own) {
      if (points.length !== 2) continue;
      const x: number = points[0]!, y: number = points[1]!;
      if (found.some((spot) => hypotBinary64(spot.u - x, spot.v - y) <= near)) continue;
      const base: ISurfaceForm = formSurface(other, x, y, near);
      if (base.type === "none") continue;
      const form: ISurfaceForm = formSurface(own, x, y, near);
      if (base.type !== "flat" || form.type !== "corner") return "ridge";
      least = Math.min(least, base.tilt);
      found.push({ u: x, v: y, form });
    }
    return { places: found, tilt: least };
  }
}

interface ISpot {
  readonly u: number;
  readonly v: number;
  readonly form: ISurfaceForm;
}

/** Corners on the other surface, and the least angle by which that may stand off the plane. */
interface ISpots {
  readonly places: readonly ISpot[];
  readonly tilt: number;
}
