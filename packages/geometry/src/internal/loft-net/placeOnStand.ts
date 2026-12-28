import { leaveLoftFrame } from "../loft-solid/leaveLoftFrame";
import { turnLoftFrame } from "../loft-solid/turnLoftFrame";
import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftStand } from "./ILoftStand";
import { cellOnLoft, placeOnLoft } from "./placeOnLoft";
import { rescaleLoftStation } from "./rescaleLoftStation";

/** Cell index of a part at a place along it and a share around it, without interpolating or framing the point. */
export function cellOnStand(
  { part: { solid }, chart }: ILoftStand,
  along: number,
  turn: number,
): number {
  return cellOnLoft(chart, rescaleLoftStation(solid, along, true), turn);
}

/** The place of a part at a place along it and a share around it, where the part stands. The place counts on the scale of its sketches' places. */
export function placeOnStand(
  { part: { frame, solid }, chart }: ILoftStand,
  along: number,
  turn: number,
): ILoftPlace {
  const place: ILoftPlace = placeOnLoft(
    chart,
    rescaleLoftStation(solid, along, true),
    turn,
  );
  return frame === null
    ? place
    : {
        ...place,
        at: leaveLoftFrame(frame, ...place.at),
        normal: turnLoftFrame(frame, ...place.normal),
      };
}
