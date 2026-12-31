import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { addScaled, scale } from "../vectors/vector3";
import type { ILineContact } from "./ILineContact";
import type { ILineStop } from "./ILineStop";
import type { IPreparedHangingContact } from "./IPreparedHangingContact";
import { departuresWithin } from "./departuresWithin";
import { hangSpan } from "./hangSpan";

/**
 * A catenary `y = a cosh(u)` over `x = a u` from `u1` to `u2`, over two supports that it touches
 * there from above. A line on a support starts in the direction `held`, radians above the horizontal.
 */
interface ICase {
  readonly a: number;
  readonly left: IEnd;
  readonly right: IEnd;
}
interface IEnd {
  readonly u: number;
  readonly radius: number;

  /** Direction where the arc begins, or `null` for a place on top that the line leaves upwards. */
  readonly held: number | null;
}

const CASES: readonly ICase[] = [
  { a: 1, left: { u: -0.8, radius: 0.5, held: 0.7 }, right: { u: 1.1, radius: 0.2, held: -0.5 } },
  { a: 2, left: { u: -0.5, radius: 0.1, held: 0.3 }, right: { u: 0.3, radius: 0.8, held: -0.4 } },
  { a: 0.25, left: { u: -1.6, radius: 1, held: 0.7 }, right: { u: 0.6, radius: 0.3, held: -1 } },
  { a: 1, left: { u: -1.5, radius: 0.5, held: 0.5 }, right: { u: -0.4, radius: 0.3, held: null } },
];

test("a pair of places passes only while the exact one lies within the reach of both", (): void => {
  for (const [index, each] of CASES.entries())
    for (const round of [true, false])
      for (const heading of [0, 2.2])
        for (const reach of [1e-5, 1e-7])
          for (const first of OFFSETS)
            for (const last of each.right.held === null ? [0] : OFFSETS) {
              const passed: boolean = judge(each, round, heading, reach, first, last);
              const told: string = JSON.stringify({ index, round, heading, reach, first, last });
              if (Math.abs(first) > 1 || Math.abs(last) > 1) assert.ok(!passed, told);
              if (first === 0 && last === 0) assert.ok(passed, told);
            }
});

/** How far each arc is longer than the exact one, in shares of the reach. */
const OFFSETS: readonly number[] = [0, 0.2, -0.2, 1.2, -1.2, 3, -3];

function judge(
  { a, left, right }: ICase, round: boolean, heading: number, reach: number, first: number, last: number,
): boolean {
  const across: IAutoMovieVector3 = { x: Math.cos(heading), y: 0, z: Math.sin(heading) };
  const start = prepare(left, 1, first * reach);
  const end = prepare(right, -1, last * reach);
  // Both arcs and the free line spend one length.
  const length: number = a * (Math.sinh(right.u) - Math.sinh(left.u)) - (first + last) * reach;
  return departuresWithin(hangSpan(start.at, end.at, length, 1, Number.EPSILON), start, end, reach);

  function direction(angle: number): IAutoMovieVector3 {
    return { ...scale(across, Math.cos(angle)), y: Math.sin(angle) };
  }

  function outward(angle: number): IAutoMovieVector3 {
    return { ...scale(across, -Math.sin(angle)), y: Math.cos(angle) };
  }

  /** @param way 1 for the end that the line leaves forwards, -1 for the other one. */
  function prepare(
    { u, radius, held }: IEnd, way: 1 | -1, longer: number,
  ): { readonly at: IAutoMovieVector3; readonly prepared: IPreparedHangingContact; readonly arc: ILineContact | undefined } {
    const place: IAutoMovieVector3 = { ...scale(across, a * u), y: a * Math.cosh(u) };
    const tangent: number = held === null ? 0 : Math.atan(Math.sinh(u));
    const center: IAutoMovieVector3 = addScaled(place, outward(tangent), -radius);
    const body: ILineStop.IRound = {
      type: "round", at: center, radius, side: null,
      axis: round ? null : { x: -across.z, y: 0, z: across.x },
    };
    const from: number = held ?? tangent;
    const on = (angle: number, r: number = radius): IAutoMovieVector3 => addScaled(center, outward(angle), r);
    const prepared: IPreparedHangingContact = {
      contact: { point: on(from), body }, body, normal: outward(from), center,
    };
    if (held === null) return { at: place, prepared, arc: undefined };
    // The line turns downwards over a support, so either arc grows against its held end.
    const turn: number = tangent - way * longer / radius - from;
    const at = (share: number, r?: number): IAutoMovieVector3 => on(from + share * turn, r);
    const arc: ILineContact = {
      type: "contact", body, radius, from: at(0), to: at(1), at,
      turn: Math.abs(turn), length: radius * Math.abs(turn),
      tangent: (share) => scale(direction(from + share * turn), way),
    };
    return { at: arc.to, prepared, arc };
  }
}
