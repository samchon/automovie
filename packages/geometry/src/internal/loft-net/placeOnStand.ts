import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftStand } from "./ILoftStand";
import { placeOnLoft } from "./placeOnLoft";
import { rescaleLoftStation } from "./rescaleLoftStation";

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
  if (frame === null) return place;
  const { axes: [p, q, r], origin } = frame;
  const ax: number = place.at[0];
  const ay: number = place.at[1];
  const az: number = place.at[2];
  const nx: number = place.normal[0];
  const ny: number = place.normal[1];
  const nz: number = place.normal[2];
  return {
    distance: place.distance,
    at: [
      (p[0] * ax + q[0] * ay + r[0] * az) + origin[0],
      (p[1] * ax + q[1] * ay + r[1] * az) + origin[1],
      (p[2] * ax + q[2] * ay + r[2] * az) + origin[2],
    ],
    normal: [
      p[0] * nx + q[0] * ny + r[0] * nz,
      p[1] * nx + q[1] * ny + r[1] * nz,
      p[2] * nx + q[2] * ny + r[2] * nz,
    ],
    vertices: place.vertices,
    shares: place.shares,
    rise: place.rise,
    cell: place.cell,
    station: place.station,
    turn: place.turn,
  };
}
