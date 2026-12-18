import assert from "node:assert/strict";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieArchetypeJerseyBarrier } from "../../architecture/structure/AutoMovieArchetypeJerseyBarrier";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";

/**
 * FHWA-RD-89-036, Figure 1: the New Jersey shape's lower face rises at 55
 * degrees from the ground.
 */
const LOWER_FACE: number = 55;

/** The lower block's vertices as they stand in the model. */
function lowerVertices(seed: number | undefined): {
  points: IAutoMovieVector3[];
  curb: number;
  rise: number;
  width: number;
} {
  const barrier = requireArchetypeFixture(
    AutoMovieArchetypeJerseyBarrier.create({}, seed),
  );
  const part = barrier.parts.find(({ id }) => id === "lower")!;
  assert.equal(part.geometry.type, "mesh");
  if (part.geometry.type !== "mesh") throw new Error("unreachable");
  const { positions } = part.geometry.mesh;
  const points: IAutoMovieVector3[] = [];
  for (let i: number = 0; i < positions.length; i += 3) {
    const local = AutoMovieCoreVector3.create(
      positions[i]!,
      positions[i + 1]!,
      positions[i + 2]!,
    );
    const { transform } = part;
    points.push(
      transform === null
        ? local
        : AutoMovieCoreVector3.add(
            transform.translation,
            AutoMovieCoreQuaternion.rotateVector(transform.rotation, local),
          ),
    );
  }
  const { curb, lowerFace, width } = barrier.dimensions;
  return { points, curb: curb!, rise: lowerFace!, width: width! };
}

describe("the Jersey barrier's lower faces", (): void => {
  for (const seed of [undefined, 1, 2, 3, 4, 5])
    for (const [side, sign] of [
      ["front", 1],
      ["back", -1],
    ] as const)
      test(`slopes the ${side} face at 55 degrees, seed ${seed}`, (): void => {
        const { points, curb, rise, width } = lowerVertices(seed);
        const bottom: number = Math.min(...points.map(({ y }) => y));
        const top: number = Math.max(...points.map(({ y }) => y));
        /** How far this side reaches at a height, outward positive. */
        const reach = (height: number, towards: number): number =>
          Math.max(
            ...points
              .filter(({ y }) => Math.abs(y - height) < 1e-9)
              .map(({ z }) => towards * z),
          );
        const foot: number = reach(bottom, sign);
        const head: number = reach(top, sign);
        const slope: number =
          (Math.atan2(top - bottom, foot - head) * 180) / Math.PI;
        assert.ok(Math.abs(slope - LOWER_FACE) < 1e-6, `${slope} degrees`);
        // The face starts at the curb's top edge and rises its stated height.
        assert.ok(Math.abs(bottom - curb) < 1e-9, `${bottom}`);
        assert.ok(Math.abs(top - bottom - rise) < 1e-9, `${top - bottom}`);
        // The two feet stand the base's width apart.
        const base: number = foot + reach(bottom, -sign);
        assert.ok(Math.abs(base - width) < 1e-9, `${base}`);
      });
});
