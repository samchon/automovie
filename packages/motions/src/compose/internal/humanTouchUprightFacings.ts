import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";

import { HUMAN_TOUCH_UPRIGHT_SPAN } from "./HUMAN_TOUCH_UPRIGHT_SPAN";
import { HUMAN_TOUCH_UPRIGHT_STEP } from "./HUMAN_TOUCH_UPRIGHT_STEP";

/*
 * The candidate facings of an upright vessel at a region: its level normal
 * turned by multiples of `STEP` degrees within `SPAN` either way, head on
 * first and then alternately either way, so a search that keeps the first of
 * equals keeps the one nearest head on. Of the two turns of one size the
 * hand's side decides which comes first, a left hand's the mirror image of a
 * right hand's, so a scene and its mirror image search mirrored facings in
 * one order.
 * Parameter normal: The region's outward normal, world.
 * Parameter level: The length of the normal's level part.
 * Parameter span: The turn either way of head on, degrees, a multiple of `STEP`;
 * `SPAN` when absent. A search whose vessel's side about its own axis is
 * free as well (`handToFaceVessel`) needs only the turn between two sides.
 * Parameter side: The hand the vessel is in; the right when absent.
 * Returns: The level unit directions, world.
 */
export function humanTouchUprightFacings(
  normal: IAutoMovieVector3,
  level: number,
  span: number = HUMAN_TOUCH_UPRIGHT_SPAN,
  side: AutoMovieHumanSide = "right",
): IAutoMovieVector3[] {
  const first: 1 | -1 = side === "left" ? -1 : 1;
  const out: IAutoMovieVector3[] = [];
  for (let k: number = 0; k <= 2 * Math.floor(span / HUMAN_TOUCH_UPRIGHT_STEP + 1e-9); k++) {
    const turn: number =
      ((k % 2 === 0 ? 1 : -1) * first * Math.ceil(k / 2) * HUMAN_TOUCH_UPRIGHT_STEP * Math.PI) /
      180;
    out.push({
      x: (normal.x * Math.cos(turn) + normal.z * Math.sin(turn)) / level,
      y: 0,
      z: (normal.z * Math.cos(turn) - normal.x * Math.sin(turn)) / level,
    });
  }
  return out;
}
