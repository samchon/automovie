import {
  atan2Binary64,
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import type { IRouteBorder } from "./IRouteBorder";
import type { IRouteFoot } from "./IRouteFoot";
import type { IRouteGround } from "./IRouteGround";
import type { IRoutePiece } from "./IRoutePiece";
import type { IRoutePose } from "./IRoutePose";

/**
 * Find the shares of a piece at which a contact crosses a border of the ground,
 * just before and just after each, in order.
 *
 * A contact goes along a line, or on a circle about the centre of the turn. Each
 * crossing with a line or a circle of the ground is closed form.
 *
 * @param feet The contacts where the piece starts.
 * @param finest Metres of a contact's way below which nothing is read apart. A
 *   border that a contact only grazes is read on it and not beside it.
 */
export function crossRouteBorders(
  ground: IRouteGround, { x: startX, z: startZ, heading }: IRoutePose, piece: IRoutePiece, feet: readonly IRouteFoot[],
  finest: number,
): readonly number[] {
  const { length, turn } = piece;
  const from: number = heading + piece.course;
  const sin: number = sinBinary64(from), cos: number = cosBinary64(from);
  // The centre of the turn, as `moveRoutePose` lays it.
  const centreX: number = turn === 0 ? 0 : startX + length / turn * cos;
  const centreZ: number = turn === 0 ? 0 : startZ - length / turn * sin;
  const goX: number = length * sin, goZ: number = length * cos;
  const min = { x: Infinity, z: Infinity }, max = { x: -Infinity, z: -Infinity };
  for (const { x, z } of feet) {
    const way: number = turn === 0
      ? 0
      : hypotBinary64(x - centreX, z - centreZ) * Math.abs(turn);
    min.x = Math.min(min.x, x - way, x + (turn === 0 ? goX : 0));
    min.z = Math.min(min.z, z - way, z + (turn === 0 ? goZ : 0));
    max.x = Math.max(max.x, x + way, x + (turn === 0 ? goX : 0));
    max.z = Math.max(max.z, z + way, z + (turn === 0 ? goZ : 0));
  }
  const borders: readonly IRouteBorder[] = ground.borders(min, max);
  const shares: number[] = [];
  if (borders.length > 0)
    for (const foot of feet)
      for (const border of borders)
        if (turn === 0) line(foot, border);
        else arc(foot, border);
  return shares.sort((a, b) => a - b);

  function line({ x, z }: IRouteFoot, border: IRouteBorder): void {
    if (length === 0) return;
    const offX: number = border.x - x, offZ: number = border.z - z;
    if (border.radius === 0) {
      const { dx, dz } = border;
      const cross: number = goX * dz - goZ * dx;
      if (cross === 0) return;
      const along: number = (offX * goZ - offZ * goX) / cross;
      if (along < 0 || along > 1) return;
      add(
        (offX * dz - offZ * dx) / cross,
        border,
        Math.abs(cross) / (length * hypotBinary64(dx, dz)),
        length,
        x,
        z,
      );
      return;
    }
    // Half the chord that the line cuts out of the circle.
    const middle: number = (offX * goX + offZ * goZ) / (length * length);
    const missX: number = offX -
      middle * goX, missZ: number = offZ -
      middle * goZ;
    const square: number = border.radius * border.radius -
      missX * missX -
      missZ * missZ;
    if (square < 0) return;
    const half: number = Math.sqrt(square);
    for (const share of [middle - half / length, middle + half / length])
      add(share, border, half / border.radius, length, x, z);
  }

  function arc({ x, z }: IRouteFoot, border: IRouteBorder): void {
    const u: number = x - centreX, v: number = z - centreZ;
    const radius: number = hypotBinary64(u, v);
    if (radius === 0) return;
    const offX: number = border.x - centreX, offZ: number = border.z - centreZ;
    if (border.radius === 0) {
      const { dx, dz } = border;
      const size: number = hypotBinary64(dx, dz);
      const middle: number = -(offX * dx + offZ * dz) / size;
      const missX: number = offX +
        middle * dx / size, missZ: number = offZ +
        middle * dz / size;
      const square: number = radius * radius - missX * missX - missZ * missZ;
      if (square < 0) return;
      const half: number = Math.sqrt(square);
      for (const along of [middle - half, middle + half])
        if (along >= 0 && along <= size)
          hit(offX + along * dx / size, offZ + along * dz / size, half / radius);
      return;
    }
    const apart: number = hypotBinary64(offX, offZ);
    if (apart === 0) return;
    const middle: number = (radius * radius - border.radius * border.radius +
      apart * apart) /
      (2 *
      apart);
    const square: number = radius * radius - middle * middle;
    if (square < 0) return;
    const half: number = Math.sqrt(square);
    const alongX: number = offX / apart, alongZ: number = offZ / apart;
    for (const side of [half, -half])
      hit(middle * alongX - side * alongZ, middle * alongZ + side * alongX, half * apart / (radius * border.radius));

    /** Add a place on the contact's circle, from its centre. */
    function hit(toX: number, toZ: number, steep: number): void {
      // The turn from the start, positive from +Z to +X.
      const angle: number = atan2Binary64(v * toX - u * toZ, u * toX + v * toZ) *
        Math.sign(turn);
      add(
        (angle < 0 ? angle + 2 * Math.PI : angle) / Math.abs(turn),
        border,
        steep,
        radius * Math.abs(turn),
        x,
        z,
      );
    }
  }

  /** @param steep Sine of the angle between the way and the border. */
  function add(
    share: number,
    { x, z, rim }: IRouteBorder,
    steep: number,
    way: number,
    footX: number,
    footZ: number,
  ): void {
    const near: number = Math.max(
      rim,
      placeWeldDistance([
        { x: footX, z: footZ },
        { x, z },
      ]),
    );
    const off: number = OFF * near / steep;
    for (
      const place of
      off <= finest ? [share - off / way, share + off / way] : [share]
    )
      if (place > 0 && place < 1) shares.push(place);
  }
}

/** Rims that a reading stands off a border, so that rounding leaves it on its side. */
const OFF: number = 2;
