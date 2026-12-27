import { enterLoftFrame } from "../loft-solid/enterLoftFrame";
import { leaveLoftFrame } from "../loft-solid/leaveLoftFrame";
import { turnLoftFrame } from "../loft-solid/turnLoftFrame";
import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftStand } from "./ILoftStand";
import { walkOnLoft } from "./walkOnLoft";

/** Walk to the closest place of a part where it stands, from a cell near it. */
export function walkOnStand(
  { part: { frame }, chart }: ILoftStand, start: number, x: number, y: number, z: number,
): ILoftPlace {
  if (frame === null) return walkOnLoft(chart, start, x, y, z);
  const place: ILoftPlace = walkOnLoft(
    chart,
    start,
    ...enterLoftFrame(frame, x, y, z),
  );
  return {
    ...place,
    at: leaveLoftFrame(frame, ...place.at),
    normal: turnLoftFrame(frame, ...place.normal),
  };
}
