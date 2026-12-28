import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector as V,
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
 * @returns The way out, and how far along it the trunk's skin and the plane lie. Away from the plane that is `Infinity`.
 */
export function reachHumanHalf(
  trunk: Pick<IHumanLimbTube, "placeOf" | "over" | "girdle">, bone: AutoMovieVector3Tuple, clear: number, turn: number,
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
  const place: number | null = trunk.placeOf(bone);
  if (place === null) return { out, skin: far, wall };
  const over = (way: number): number => trunk.over(V.add(bone, V.scale(out, way)), place);
  if (wall < far) {
    const deep: number = -over(wall);
    if (deep >= 0) return { out, skin: wall + deep, wall };
  }
  return {
    out,
    skin: AutoMovieGeometryIllinois.root(over, 0, Math.min(wall, far), SEEN, ROUNDS) ?? far,
    wall,
  };
}

/** The trunk's skin is looked for this far from the bone of the thigh, as a share of the trunk's mean radius. */
const LOOK: number = 2;
/** Derived: a tenth of the 0.01 mm to which the tape of the thigh is met, so the tape reads no error of the skin. */
const SEEN: number = 1e-3;
const ROUNDS: number = 24;
