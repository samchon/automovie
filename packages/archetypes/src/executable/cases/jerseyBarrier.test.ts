import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeJerseyBarrier } from "../../templates/architecture/AutoMovieArchetypeJerseyBarrier";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";

const fixture = openPartFixture({
  barrier: AutoMovieArchetypeJerseyBarrier.part({ length: 3, massPerMetre: 740 }),
});
afterAll(() => fixture.close());

const ref = { type: "reference", target: "part-model", id: "barrier" } as const;
const scene = requireArchetypeFixture(
  fixture.compiler.model.product(ref, { type: "scene" }),
);
const affordances = requireArchetypeFixture(
  fixture.compiler.model.product(ref, { type: "affordances" }),
);
const features = requireArchetypeFixture(
  fixture.compiler.model.product(ref, { type: "features" }),
);

/** A block's vertices as they stand in the model. */
function vertices(id: "lower" | "upper"): IAutoMovieVector3[] {
  const ids = new Set(features.filter(({ source }) => source.path.at(-1) === id).map(({ partId }) => partId));
  const matched = scene.parts.filter((each) => ids.has(each.id));
  assert.ok(matched.length > 0, `no scene part for ${id}`);
  assert.equal(matched.length, ids.size, `every ${id} cell reaches the scene`);
  const points: IAutoMovieVector3[] = [];
  for (const part of matched) {
    assert.equal(part.geometry.type, "mesh");
    if (part.geometry.type !== "mesh") throw new Error("unreachable");
    const { positions } = part.geometry.mesh;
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
  }
  return points;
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

describe("the Jersey barrier", (): void => {
  test("stands each corner of both faces at its figure", (): void => {
    const lower = vertices("lower");
    const upper = vertices("upper");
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

  test("runs its upper faces from the lower ones to the top and its front edge", (): void => {
    const lower = vertices("lower");
    const upper = vertices("upper");
    const joint = span(ring(lower, "max"));
    const foot = span(ring(upper, "min"));
    const head = span(ring(upper, "max"));
    // No ledge: the upper block starts exactly where the lower one ends.
    near(foot.height, joint.height, "joint height");
    near(foot.front, joint.front, "front joint");
    near(foot.back, joint.back, "back joint");
    const middle = affordances.find(({ id }) => id === "top")!.frame.translation;
    near(middle.y, head.height, "top site height");
    near(middle.z, (head.front + head.back) / 2, "top site in the middle");
    const edge = affordances.find(({ id }) => id === "edge")!.frame.translation;
    near(edge.y, head.height, "edge height");
    near(edge.z, head.front, "edge on the front");
  });

  // FHWA-RD-89-036, Figure 1: the lower face rises at 55 degrees from the ground.
  test("slopes both lower faces at 55 degrees", (): void => {
    const lower = vertices("lower");
    const feet = span(ring(lower, "min"));
    const head = span(ring(lower, "max"));
    for (const [side, run] of [
      ["front", feet.front - head.front],
      ["back", head.back - feet.back],
    ] as const) {
      const slope: number =
        (Math.atan2(head.height - feet.height, run) * 180) / Math.PI;
      assert.ok(Math.abs(slope - 55) < 1e-6, `${side}: ${slope} degrees`);
    }
  });
});
