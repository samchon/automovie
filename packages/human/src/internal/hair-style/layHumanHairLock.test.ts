import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairShell } from "../scalp-hair/IHumanHairShell";
import { HUMAN_HAIR_WAYS } from "./HUMAN_HAIR_WAYS";
import type { IHumanHairBody } from "./IHumanHairBody";
import type { IHumanHairLead } from "./IHumanHairLead";
import { layHumanHairLock } from "./layHumanHairLock";

/** A round head of ten centimetres whose skin waves by a millimetre every five. */
const radius = (x: number, y: number, z: number): number =>
  0.1 + 0.001 * AutoMovieGeometryMath.sin(2 * Math.PI * AutoMovieGeometryMath.atan2(y, AutoMovieGeometryMath.hypot(x, z)) * 0.1 / 0.005);
const shell: IHumanHairShell = {
  base: -0.13,
  radius,
  clear(points: Float64Array, at: number, margin: number): void {
    const size: number = AutoMovieGeometryMath.hypot(points[at]!, points[at + 1]!, points[at + 2]!);
    const grow: number = Math.max(1, (radius(points[at]!, points[at + 1]!, points[at + 2]!) + margin) / size);
    for (let axis: number = 0; axis < 3; ++axis) points[at + axis]! *= grow;
  },
};
const body: IHumanHairBody = { roof: -1, side: (): 1 | -1 => 1, clear: (): boolean => false };

test("a lock that stands goes straight on over uneven skin", (): void => {
  for (let elevation: number = 10; elevation <= 50; elevation += 0.5) {
    // Behind the head, over three degrees downhill, and as good as upright.
    const at = (degrees: number): number[] =>
      [-AutoMovieGeometryMath.cos(degrees * Math.PI / 180), AutoMovieGeometryMath.sin(degrees * Math.PI / 180), 0];
    const root: number[] = at(elevation);
    const lead: IHumanHairLead = {
      root: Float64Array.from(root),
      ways: Float64Array.from(Array.from({ length: HUMAN_HAIR_WAYS }, (_: unknown, k: number): number[] =>
        [...at(elevation - 3 * k / (HUMAN_HAIR_WAYS - 1)), 0.3]).flat()),
      length: 0.07, rise: 88 * Math.PI / 180, hold: 1, turn: 0, width: 0.008, gather: 0, stagger: 0, weight: 1,
      tie: -1, rope: null, row: false,
    };
    const start: number[] = root.map((value: number): number => value * radius(root[0]!, root[1]!, root[2]!));
    const { path, held }: ReturnType<typeof layHumanHairLock> = layHumanHairLock(lead, start, root, 0.07, shell, body, 56);
    assert.ok(held > 0.01 && held < 0.05, `${elevation} ${held}`);
    // What follows its way keeps the direction of the last centimetre of it.
    const last: number = Math.round(held / (0.07 / 55));
    const way = (from: number, to: number): number[] => {
      const step: number[] = [0, 1, 2].map((axis: number): number => path[3 * to + axis]! - path[3 * from + axis]!);
      return step.map((value: number): number => value / AutoMovieGeometryMath.hypot(step[0]!, step[1]!, step[2]!));
    };
    const before: number[] = way(last - 7, last);
    const turned: number = AutoMovieGeometryMath.acos(Math.min(1, way(last, 55)
      .reduce((sum: number, value: number, axis: number): number => sum + value * before[axis]!, 0))) * 180 / Math.PI;
    assert.ok(turned < 3, `${elevation} turns by ${turned}`);
  }
});
