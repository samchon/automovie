import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftStand } from "./ILoftStand";
import { walkOnLoft } from "./walkOnLoft";

/** Walk to the closest place of a part where it stands, from a cell near it. */
export function walkOnStand(
  { part: { frame }, chart }: ILoftStand, start: number, x: number, y: number, z: number,
): ILoftPlace {
  if (frame === null) return walkOnLoft(chart, start, x, y, z);
  const { axes: [p, q, r], origin } = frame;
  const a: number = x - origin[0];
  const b: number = y - origin[1];
  const c: number = z - origin[2];
  const place: ILoftPlace = walkOnLoft(
    chart,
    start,
    p[0] * a + p[1] * b + p[2] * c,
    q[0] * a + q[1] * b + q[2] * c,
    r[0] * a + r[1] * b + r[2] * c,
  );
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
