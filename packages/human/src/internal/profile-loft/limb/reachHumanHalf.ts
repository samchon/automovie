import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";

/**
 * How far the half of the hip that belongs to one thigh reaches from the bone.
 *
 * Both tapes lie level, however the bone leans, so the way out is level too. It stays in one section of the trunk, whose place is looked for
 * once.
 *
 * Where the plane still lies in the trunk, the skin counts as far beyond it as the plane is deep there. The way itself can pass the bottom of
 * the cleft closely and go on into the other buttock. Its skin over there lies far away, so the half kept a sharp corner beside the cleft,
 * which came out of the trunk as a knot.
 *
 * @param bone Point of the thigh's bone.
 * @param clear Way from the middle of the body to the plane at which the thigh ends.
 * @param turn Direction in degrees from the inner side to the front.
 * @param section Section at the bone when several rays leave the same point.
 * @returns The way out, and how far along it the trunk's skin and the plane lie. Away from the plane that is `Infinity`.
 */
export function reachHumanHalf(
  trunk: Pick<IHumanLimbTube, "placeOf" | "over" | "girdle">, bone: AutoMovieVector3Tuple, clear: number, turn: number,
  section?: ISection,
): { readonly out: AutoMovieVector3Tuple; readonly skin: number; readonly wall: number } {
  const angle: number = turn * Math.PI / 180;
  const inward: number = AutoMovieGeometryMath.cos(angle);
  const out: AutoMovieVector3Tuple = [
    -inward,
    0,
    AutoMovieGeometryMath.sin(angle),
  ];
  const wall: number = inward > 0 ? (bone[0] - clear) / inward : Infinity;
  const far: number = LOOK * trunk.girdle;
  const place = section ? section.place : trunk.placeOf(bone);
  if (place === null) return { out, skin: far, wall };
  const over = (way: number): number => trunk.over(AutoMovieGeometrySolidVector.add(bone, AutoMovieGeometrySolidVector.scale(out, way)), place);
  const atWall = wall < far ? over(wall) : undefined;
  if (atWall !== undefined && atWall <= 0) return { out, skin: wall - atWall, wall };
  // The root starts at the same bone on every ray and can end at the
  // plane measured just above. Reuse only the exact bracket endpoints.
  const residual = (way: number): number => {
    if (way === wall && atWall !== undefined) return atWall;
    if (way !== 0 || !section) return over(way);
    section.height ??= over(0);
    return section.height;
  };
  return {
    out,
    skin: AutoMovieGeometryIllinois.root(residual, 0, Math.min(wall, far), SEEN, ROUNDS) ?? far,
    wall,
  };
}

/** The trunk's skin is looked for this far from the bone of the thigh, as a share of the trunk's mean radius. */
const LOOK: number = 2;
/** Derived: a tenth of the 0.01 mm to which the tape of the thigh is met, so the tape reads no error of the skin. */
const SEEN: number = 1e-3;
const ROUNDS: number = 24;

/** One horizontal cut through the hip, with the signed reading at the bone once it is needed. */
interface ISection {
  readonly place: number | null;
  height?: number;
}
