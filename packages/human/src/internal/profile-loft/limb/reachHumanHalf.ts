import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { gapToHumanSkin } from "./gapToHumanSkin";

/**
 * How far the half of the hip that belongs to one thigh reaches from the bone.
 *
 * Both tapes lie level, however the bone leans, so the way out is level too.
 *
 * @param bone Point of the thigh's bone.
 * @param clear Way from the middle of the body to the plane at which the thigh ends.
 * @param turn Direction in degrees from the inner side to the front.
 * @returns The way out, and how far along it the trunk's skin and the plane lie. Away from the plane that is `Infinity`.
 */
export function reachHumanHalf(
  trunk: IHumanLimbTube, bone: AutoMovieVector3Tuple, clear: number, turn: number,
): { readonly out: AutoMovieVector3Tuple; readonly skin: number; readonly wall: number } {
  const angle: number = turn * Math.PI / 180;
  const inward: number = AutoMovieGeometryMath.cos(angle);
  const out: AutoMovieVector3Tuple = [
    -inward,
    0,
    AutoMovieGeometryMath.sin(angle),
  ];
  const far: number = LOOK * trunk.girdle;
  return {
    out,
    skin: gapToHumanSkin(trunk, bone, out, far) ?? far,
    wall: inward > 0 ? (bone[0] - clear) / inward : Infinity,
  };
}

/** The trunk's skin is looked for this far from the bone of the thigh, as a share of the trunk's mean radius. */
const LOOK: number = 2;
