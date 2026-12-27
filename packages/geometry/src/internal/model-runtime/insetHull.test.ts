import type { IAutoMoviePhysicalHullFaces, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { solidHullMass } from "../physical-mass-properties/solidHullMass";
import { insetHull } from "./insetHull";

import { intersectInsetPlanes } from "./intersectInsetPlanes";
import { prepareInsetPlanes } from "./prepareInsetPlanes";

const { cos, sin, tan } = AutoMovieGeometryMath;
const hull = (points: readonly IAutoMovieVector3[]): IAutoMoviePhysicalHullFaces.IHull => buildPhysicalHullFaces(points);
const volume = (inset: ReturnType<typeof insetHull>): number => solidHullMass(inset!)!.volume;
const close = (actual: number, expected: number): void =>
  assert.ok(Math.abs(actual - expected) <= 1e-9 * expected, `${actual} is not ${expected}`);

/** A regular prism whose faces stand one metre from its axis, two metres high. */
const prism = (sides: number): IAutoMoviePhysicalHullFaces.IHull => hull([-1, 1].flatMap((y) =>
  Array.from({ length: sides }, (_, k) => {
    const [turn, corner]: [number, number] = [2 * Math.PI * (k + 0.5) / sides, 1 / cos(Math.PI / sides)];
    return { x: corner * cos(turn), y, z: corner * sin(turn) };
  })));

test("the faces of a prism lie the wall within it, and more sides ask for as many more cuts", () => {
  const cuts: number[] = [];
  for (const sides of [24, 48, 96]) {
    const solid: IAutoMoviePhysicalHullFaces.IHull = prism(sides);
    const source = prepareInsetPlanes(solid, 0.1);
    let count = 0;
    const inner = intersectInsetPlanes(solid, {
      ...source,
      clip: source.clip.map((cut) => (loop: readonly IAutoMovieVector3[]) => {
        ++count;
        return cut(loop);
      }),
    });
    cuts.push(count);
    assert.deepEqual(inner, insetHull(solid, 0.1));
    assert.equal(inner!.faces.length, sides + 2);
    close(volume(inner), sides * tan(Math.PI / sides) * 0.9 * 0.9 * 1.8);
  }
  assert.ok(cuts[1]! < 2.5 * cuts[0]! && cuts[2]! < 2.5 * cuts[1]!, `${cuts.join(", ")} cuts`);
});

test("a face that the wall takes away is left out, and planes that shared no corner meet instead", () => {
  // A ridge of 0.02 m between two steep sides of a long roof. Behind a wall of 0.1 m the sides meet in an edge.
  const roof = (ridge: number, wide: number, high: number): IAutoMovieVector3[] => [-2, 2].flatMap((z) =>
    [[-wide, 0], [wide, 0], [ridge, high], [-ridge, high]].map(([x, y]) => ({ x: x!, y: y!, z })));
  const inner = insetHull(hull(roof(0.01, 1.01, 1)), 0.1);
  assert.equal(inner!.faces.length, 5);
  // Each side falls at 45 degrees and passes x = 1.01 at the floor. Moved in, it passes there at 1.01 - 0.1 * sqrt(2).
  const half: number = 1.01 - 0.1 * Math.SQRT2 - 0.1;
  close(volume(inner), half * half * 3.8);
  assert.equal(insetHull(hull(roof(0.01, 1.01, 1)), 0.5), null);
});
