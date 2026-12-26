import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_HEAD_REACH } from "./HUMAN_HEAD_REACH";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { leanHumanLimb } from "./leanHumanLimb";
import { sinkHumanLimb } from "./sinkHumanLimb";

type ITrunk = Pick<IHumanLimbTube, "reach" | "frame" | "at" | "placeOf" | "bearing" | "over">;

/** An end keeps this share of its way to the bone at least, so that no ring turns inside out. */
const KEPT: number = 0.25;
/** Steps in places and degrees over which the slope of the trunk's skin is read. */
const SLOPE: readonly [place: number, turn: number] = [1e-3, 0.5];

/**
 * Seat the head on the neck of the trunk. Up to where the trunk's end dives, the neck's
 * skin is the trunk's alone, and the root of the head lies ever deeper under it downwards.
 * From there on the head takes over the trunk's outline and passes into its own.
 *
 * The root sinks square to the trunk's skin. Over the shoulders that skin runs nearly along the way out from the neck, so
 * a way back to the bone would lead hardly under it.
 *
 * Skin of the head that stands off the neck, as the floor under the chin does, stays.
 *
 * @param rows Sketches of the head, in millimetres.
 * @param trunk The trunk whose upper end lies in the head.
 * @param girdle Mean radius of the neck, in millimetres.
 */
export function seatHumanHead(
  rows: readonly (readonly AutoMovieVector3Tuple[])[], trunk: ITrunk, girdle: number,
): AutoMovieVector3Tuple[][] {
  const { near, over, from, depth } = HUMAN_HEAD_REACH;
  const { tip = trunk.reach.to - over } = trunk.reach;
  const to: number = tip + over;
  const seat: Pick<IHumanLimbTube, "reach" | "girdle"> = { reach: { from, depth, root: tip, to, band: { from: tip, to, near } }, girdle };
  return rows.map((row) => row.map((point) => {
    const place: number | null = trunk.placeOf(point);
    if (place === null || place >= to) return point;
    const { direction, out } = trunk.bearing(point, place);
    const off: number = trunk.over(point, place);
    const apart: number = off / (near * girdle);
    const close: number = AutoMovieGeometryMath.exp(-apart * apart);
    const laid: AutoMovieVector3Tuple = V.add(point, V.scale(out, leanHumanLimb(seat, place, -off, 1)));
    const deep: number = close * sinkHumanLimb(seat, place, direction);
    if (deep <= 0) return laid;
    const radial: number = V.dot(V.sub(laid, trunk.frame(place).origin), out);
    const square: AutoMovieVector3Tuple = squareOf(trunk, place, direction, out);
    return V.sub(laid, V.scale(square, Math.min(deep, (1 - KEPT) * Math.max(0, radial) / V.dot(square, out))));
  }));
}

/** Unit way out of the trunk's skin at a place, on the side of the way out from its bone. */
function squareOf(trunk: ITrunk, place: number, direction: number, out: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  const [up, round]: typeof SLOPE = SLOPE;
  const along: AutoMovieVector3Tuple = V.sub(trunk.at(place + up, direction), trunk.at(place - up, direction));
  const across: AutoMovieVector3Tuple = V.sub(trunk.at(place, direction + round), trunk.at(place, direction - round));
  const square: AutoMovieVector3Tuple = V.unit(V.cross(along, across)) ?? out;
  const facing: number = V.dot(square, out);
  return facing === 0 ? out : facing > 0 ? square : V.scale(square, -1);
}
