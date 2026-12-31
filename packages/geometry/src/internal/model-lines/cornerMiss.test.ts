import { nclose } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { addScaled, cross, dot, normalize, scale } from "../vectors/vector3";
import type { ILineContact } from "./ILineContact";
import type { ILineStop } from "./ILineStop";
import { cornerMiss } from "./cornerMiss";

/** Turns of the arcs in radians, and the bend at each corner between them. */
interface IWay {
  readonly turns: readonly number[];
  readonly bends: readonly number[];
}

/** Points read on each arc. The greatest distance is missed by the square of their step. */
const READINGS: number = 4096;

test("arcs on a ball miss the great circle of their outer ends by what dense readings find", (): void => {
  for (const radius of [0.125, 2])
    for (const turns of [[0.3, 0.4], [1e-3, 1.2], [1.4, 1.5], [0.5, 2.4], [2, 2.1], [0.6, 1e-3, 0.7], [0.4, 1.2, 0.9]])
      for (const bend of [1e-4, 0.05, 0.9]) for (const back of [1, -1]) {
        // The second corner of three arcs turns the same way or back.
        const bends: readonly number[] = turns.slice(1).map((_, i) => (i === 0 ? bend : bend * back));
        const arcs: readonly ILineContact[] = arcsOnBall(radius, { turns, bends });
        const miss: number = cornerMiss(arcs);
        const plane: IAutoMovieVector3 = normalize(cross(arcs[0]!.from, arcs.at(-1)!.to));
        let most: number = 0;
        for (const arc of arcs)
          for (let i: number = 0; i <= READINGS; ++i)
            most = Math.max(most, Math.abs(dot(plane, arc.at(i / READINGS, 1))));
        const dense: number = radius * Math.asin(Math.min(1, most));
        const told: string = JSON.stringify({ radius, turns, bends, miss, dense });
        assert.ok(miss >= dense * (1 - 1e-6), told);
        assert.ok(miss <= dense * (1 + 1e-3), told);
      }
});

test("two equal arcs on a ball rise over the great circle as a right triangle does", (): void => {
  // The altitude halves the bend, so tan(h) = tan(p) sin(bend / 2).
  for (const turn of [0.01, 0.6, 1.2, 1.5])
    for (const bend of [1e-3, 0.1, 1]) {
      const height: number = Math.atan(Math.tan(turn) * Math.sin(bend / 2));
      const miss: number = cornerMiss(arcsOnBall(1, { turns: [turn, turn], bends: [bend] }));
      assert.ok(nclose(miss, height, 1e-9 * height + 1e-13), `${turn}, ${bend}: ${miss}, ${height}`);
    }
  // Near half a turn a small bend moves the circle by far more than an arc times the bend.
  assert.ok(cornerMiss(arcsOnBall(1, { turns: [1.5, 1.5], bends: [0.1] })) > 3 * 1.5 * 0.1);
});

test("arcs on a cylinder miss the straight way over its unrolled side", (): void => {
  for (const radius of [0.125, 2]) for (const climb of [0, 0.3]) for (const bend of [1e-4, 0.05, 0.6]) {
    for (const [first, second] of [[0.3, 0.4], [1e-3, 5], [4, 4]] as const) {
      // Height of a triangle over the side against the bend.
      const third: number = Math.sqrt(first * first + second * second + 2 * first * second * Math.cos(bend));
      const height: number = radius * first * second * Math.sin(bend) / third;
      const miss: number = cornerMiss(arcsOnCylinder(radius, climb, { turns: [first, second], bends: [bend] }));
      assert.ok(nclose(miss, height, 1e-9 * height + 1e-14), JSON.stringify({ radius, climb, bend, first, second, miss, height }));
    }
    // Two equal arcs about a short one form a trapezoid whose height is the arc times the sine of
    // the bend. Either corner alone lies within the length of the short one of a straight way.
    const short: number = 1e-6;
    const arcs: readonly ILineContact[] = arcsOnCylinder(radius, climb, { turns: [2, short, 2], bends: [bend, bend] });
    const height: number = 2 * radius * Math.sin(bend);
    assert.ok(nclose(cornerMiss(arcs), height, 1e-9 * height + 1e-14), `${radius}, ${climb}, ${bend}`);
    for (const pair of [arcs.slice(0, 2), arcs.slice(1)])
      assert.ok(cornerMiss(pair) <= radius * short, `${radius}, ${climb}, ${bend}`);
  }
});

test("arcs in one direction do not bend", (): void => {
  // The third row has its ends on one line with the centre, where many great circles pass.
  for (const turns of [[0.4, 0.9], [2, 2.5], [1, Math.PI - 1], [0.3, 0.2, 0.7]]) for (const rounding of [0, 1e-15]) {
    const way: IWay = { turns, bends: turns.slice(1).map(() => rounding) };
    for (const arcs of [arcsOnBall(2, way), arcsOnCylinder(2, 0.7, way)])
      assert.ok(cornerMiss(arcs) <= 1e-12, `${turns.join(", ")}, ${rounding}`);
  }
  assert.equal(cornerMiss([]), 0);
  assert.equal(cornerMiss(arcsOnBall(2, { turns: [2], bends: [] })), 0);
});

/** Arcs of great circles on a ball about the origin, each turned off the one before. */
function arcsOnBall(radius: number, { turns, bends }: IWay): readonly ILineContact[] {
  const body: ILineStop.IRound = {
    type: "round", at: { x: 0, y: 0, z: 0 }, radius, axis: null, side: null,
  };
  let start: IAutoMovieVector3 = { x: 2 / 3, y: -1 / 3, z: 2 / 3 };
  let way: IAutoMovieVector3 = { x: 1 / 3, y: -2 / 3, z: -2 / 3 };
  return turns.map((turn, i): ILineContact => {
    if (i > 0) {
      const bend: number = bends[i - 1]!;
      way = addScaled(scale(way, Math.cos(bend)), cross(start, way), Math.sin(bend));
    }
    const [from, ahead] = [start, way];
    const at = (share: number, r: number = radius): IAutoMovieVector3 =>
      addScaled(scale(from, r * Math.cos(share * turn)), ahead, r * Math.sin(share * turn));
    const tangent = (share: number): IAutoMovieVector3 =>
      addScaled(scale(ahead, Math.cos(share * turn)), from, -Math.sin(share * turn));
    start = at(1, 1);
    way = tangent(1);
    return { type: "contact", body, from: at(0), to: at(1), length: radius * turn, turn, radius, at, tangent };
  });
}

/** Helices on a cylinder about Z. `turns` are their lengths in radii, and the first climbs at `climb`. */
function arcsOnCylinder(radius: number, climb: number, { turns, bends }: IWay): readonly ILineContact[] {
  const body: ILineStop.IRound = {
    type: "round", at: { x: 0, y: 0, z: 0 }, radius, axis: { x: 0, y: 0, z: 1 }, side: null,
  };
  let [angle, height, pitch] = [0, 0, climb];
  return turns.map((length, i): ILineContact => {
    if (i > 0) pitch += bends[i - 1]!;
    const [from, low, level, rise] = [angle, height, Math.cos(pitch), Math.sin(pitch)];
    const at = (share: number, r: number = radius): IAutoMovieVector3 => {
      const place: number = from + share * length * level;
      return { x: r * Math.cos(place), y: r * Math.sin(place), z: low + share * length * radius * rise };
    };
    angle += length * level;
    height += length * radius * rise;
    return {
      type: "contact", body, from: at(0), to: at(1), length: radius * length, turn: length * level, radius, at,
      tangent: (share) => {
        const place: number = from + share * length * level;
        return { x: -Math.sin(place) * level, y: Math.cos(place) * level, z: rise };
      },
    };
  });
}
