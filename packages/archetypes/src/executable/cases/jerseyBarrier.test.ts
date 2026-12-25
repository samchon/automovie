import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";

import type { IAutoMovieVector3 } from "@automovie/interface";
import { afterAll, describe, test } from "vitest";

import { AutoMovieArchetypeJerseyBarrier } from "../../models/architecture/structure/AutoMovieArchetypeJerseyBarrier";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";

/**
 * FHWA-RD-89-036, Figure 1: the New Jersey shape's lower face rises at 55
 * degrees from the ground.
 */
const LOWER_FACE: number = 55;

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function build(seed: number | undefined) {
  return requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeJerseyBarrier.create({
      ...(seed === undefined ? { length: 3, massPerMetre: 740 } : {}),
    }, seed),
  )).model;
}

/** A block's vertices as they stand in the model. */
function vertices(
  barrier: ReturnType<typeof build>,
  id: "lower" | "upper",
): IAutoMovieVector3[] {
  const part = barrier.parts.find((each) => each.id === id)!;
  assert.equal(part.geometry.type, "mesh");
  if (part.geometry.type !== "mesh") throw new Error("unreachable");
  const { positions } = part.geometry.mesh;
  const points: IAutoMovieVector3[] = [];
  for (let i: number = 0; i < positions.length; i += 3) {
    const local = AutoMovieGeometryVector3.create(
      positions[i]!,
      positions[i + 1]!,
      positions[i + 2]!,
    );
    const { transform } = part;
    points.push(
      transform === null
        ? local
        : AutoMovieGeometryVector3.add(
            transform.translation,
            AutoMovieGeometryQuaternion.rotateVector(transform.rotation, local),
          ),
    );
  }
  return points;
}

/** The lower block's vertices and the figures it is built from. */
function lowerVertices(seed: number | undefined) {
  const barrier = build(seed);
  const { curb, lowerFace, width } = barrier.dimensions;
  return {
    points: vertices(barrier, "lower"),
    curb: curb!,
    rise: lowerFace!,
    width: width!,
  };
}

/** The points of a block at its lowest or its highest height. */
function ring(
  points: readonly IAutoMovieVector3[],
  end: "min" | "max",
): IAutoMovieVector3[] {
  const height: number = Math[end](...points.map(({ y }) => y));
  return points.filter(({ y }) => Math.abs(y - height) < 1e-9);
}

/** A ring's height and how far it runs front to back. */
function span(points: readonly IAutoMovieVector3[]): {
  height: number;
  front: number;
  back: number;
} {
  return {
    height: points[0]!.y,
    front: Math.max(...points.map(({ z }) => z)),
    back: Math.min(...points.map(({ z }) => z)),
  };
}

function near(actual: number, expected: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) < 1e-9,
    `${label}: ${actual}, ${expected} expected`,
  );
}

/**
 * The New Jersey section: a 24 in base under a 3 in curb, the slope breaking
 * 13 in above the ground at 10 in across, and a 6 in top 32 in high.
 */
const IN: number = AutoMovieArchetypeUnits.INCH;

describe("the Jersey barrier's section", (): void => {
  for (const seed of [undefined, 1, 2, 3, 4, 5])
    test(`stands each corner of both faces at its figure, seed ${seed}`, (): void => {
      const barrier = build(seed);
      const lower: IAutoMovieVector3[] = vertices(barrier, "lower");
      const upper: IAutoMovieVector3[] = vertices(barrier, "upper");
      const feet = span(ring(lower, "min"));
      const middle: number = (feet.front + feet.back) / 2;
      for (const [label, points, height, half] of [
        ["feet", ring(lower, "min"), 3, 12],
        ["lower head", ring(lower, "max"), 13, 5],
        ["upper foot", ring(upper, "min"), 13, 5],
        ["top", ring(upper, "max"), 32, 3],
      ] as const) {
        near(span(points).height, height * IN, `${label} height`);
        // The break's 10 in across is rounded: 10 in of rise at 55 degrees
        // from the 24 in base puts it 0.05 mm inside, so it is held to 0.1 mm.
        const within: number = half === 5 ? 1e-4 : 1e-9;
        // Every corner of a ring lies on one of the two faces.
        for (const { z } of points)
          assert.ok(
            Math.abs(Math.abs(z - middle) - half * IN) < within,
            `${label} corner: ${Math.abs(z - middle)}`,
          );
        assert.ok(
          points.some(({ z }) => z > middle) &&
            points.some(({ z }) => z < middle),
          `${label} on both faces`,
        );
      }
    });
});

describe("the Jersey barrier's upper faces", (): void => {
  for (const seed of [undefined, 1, 2, 3, 4, 5])
    test(`run from the lower faces to the top and its front edge, seed ${seed}`, (): void => {
      const barrier = build(seed);
      const upper: IAutoMovieVector3[] = vertices(barrier, "upper");
      const joint = span(ring(vertices(barrier, "lower"), "max"));
      const foot = span(ring(upper, "min"));
      const head = span(ring(upper, "max"));
      // No ledge: the upper block starts exactly where the lower one ends.
      near(foot.height, joint.height, "joint height");
      near(foot.front, joint.front, "front joint");
      near(foot.back, joint.back, "back joint");
      const { height, top } = barrier.dimensions;
      near(head.height, height!, "top height");
      near(head.front - head.back, top!, "top depth");
      // Both faces lean in by the same amount about the barrier's middle.
      near(head.front + head.back, foot.front + foot.back, "symmetry");
      assert.ok(head.front < foot.front, "the front face leans in");
      const middle = barrier.affordances.find(({ id }) => id === "top")!.frame.translation;
      near(middle.y, head.height, "top site height");
      near(middle.z, (head.front + head.back) / 2, "top site in the middle");
      const edge = barrier.affordances.find(({ id }) => id === "edge")!.frame.translation;
      near(edge.y, head.height, "edge height");
      near(edge.z, head.front, "edge on the front");
    });
});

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
