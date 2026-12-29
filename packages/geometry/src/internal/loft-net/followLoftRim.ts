import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { dot } from "../vectors/tuple3/dot";
import { sub } from "../vectors/tuple3/sub";
import type { ILoftRimMeeting } from "./ILoftRimMeeting";
import type { ILoftStand } from "./ILoftStand";
import { meetLoftStands } from "./meetLoftStands";

type Point = ILoftRimMeeting["at"];
type Meeting = NonNullable<ReturnType<typeof meetLoftStands>>;

/** ESTIMATES: project the chord directly where both halves shorten by at least a third. */
const SHORT: number = 0.68;
/** Advance a little over half a cell on the tangent, leaving room for projection back to the curve. */
const STEP: number = 0.55;

/**
 * Sample a closed intersection where a bearing has several exits.
 * A midpoint that projects close to an end may have fallen on another branch.
 * In that case follow the tangent from the first meeting, correcting each
 * step on both skins. Keep the arc only when it reaches the second meeting.
 */
export function followLoftRim(
  stands: readonly [ILoftStand, ILoftStand], joined: boolean, cell: number,
  from: ILoftRimMeeting, to: ILoftRimMeeting, holds: readonly [number, number] | undefined, share: number,
): ILoftRimMeeting | null {
  const meet = (previous: Pick<Meeting, "places">, at: Point): Meeting | null => meetLoftStands({
    stands, joined: () => joined, cells: [previous.places[0]!.cell, previous.places[1]!.cell], from: at, holds,
  });
  const place = (met: Meeting): ILoftRimMeeting => ({ at: met.at, places: [met.places[0]!, met.places[1]!] });
  const chord = sub(to.at, from.at);
  const width = hypotBinary64(...chord);
  const projected = meet(from, along(from.at, chord, share));
  if (width <= cell || (projected && Math.max(distance(from.at, projected.at), distance(to.at, projected.at)) <= SHORT * width))
    return projected && place(projected);

  const first = meet(from, from.at);
  if (!first?.line) return null;
  const forward = dot(first.line, chord) >= 0 ? 1 : -1;
  // A curve can initially go away from the chord. Bound each search to about three chord lengths.
  const limit = 6 * width / cell + 4;
  for (const sign of [forward, -forward]) {
    let here: Meeting = first;
    let last: Point = first.line;
    const arc: Meeting[] = [];
    for (let i = 1; i <= limit && here.line; ++i) {
      const [x, y, z] = here.line;
      const direction: Point = dot(last, here.line) < 0 ? [-x, -y, -z] : here.line;
      const next = meet(here, along(here.at, direction, sign * STEP * cell));
      if (!next) break;
      const step = distance(next.at, here.at);
      if (step < 0.01 * cell || step > 0.95 * cell) break;
      arc.push(next);
      if (distance(next.at, to.at) < cell) return place(arc[Math.floor(arc.length / 2)]!);
      here = next;
      last = direction;
    }
  }
  return null;
}

function along(at: Point, direction: Point, length: number): Point {
  return [at[0] + length * direction[0], at[1] + length * direction[1], at[2] + length * direction[2]];
}

function distance(a: Point, b: Point): number {
  return hypotBinary64(...sub(a, b));
}
