import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeAtm } from "../../models/architecture/structure/AutoMovieArchetypeAtm";
import { MACHINE_INPUTS } from "./internal/MACHINE_INPUTS";

function maxZOf(parts: readonly IAutoMovieModelPart[], needle: string): number {
  const matched = parts.filter(({ id }) => id.includes(needle));
  assert.ok(matched.length > 0, `no scene part matching ${needle}`);
  let high = -Infinity;
  for (const part of matched) {
    assert.equal(part.geometry.type, "mesh");
    if (part.geometry.type !== "mesh") throw new Error("unreachable");
    const { positions } = part.geometry.mesh;
    for (let i = 0; i < positions.length; i += 3) {
      const local: IAutoMovieVector3 = AutoMovieGeometryVector3.create(
        positions[i]!,
        positions[i + 1]!,
        positions[i + 2]!,
      );
      const world =
        part.transform === null
          ? local
          : AutoMovieGeometryVector3.add(
              part.transform.translation,
              AutoMovieGeometryQuaternion.rotateVector(part.transform.rotation, local),
            );
      if (world.z > high) high = world.z;
    }
  }
  return high;
}

describe("an ATM", (): void => {
  const fixture = openPartFixture({
    atm: AutoMovieArchetypeAtm.part({ mass: MACHINE_INPUTS.atm.mass }),
  });
  afterAll(() => fixture.close());

  const ref = { type: "reference", target: "part-model", id: "atm" } as const;
  const affordances = requireArchetypeFixture(
    fixture.compiler.model.product(ref, { type: "affordances" }),
  );
  const scene = requireArchetypeFixture(
    fixture.compiler.model.product(ref, { type: "scene" }),
  );

  test("sets its upright screen back in the cabinet's front", (): void => {
    const screen = affordances.find(({ id }) => id === "face")!;
    assert.ok(
      Math.abs(AutoMovieGeometryTransform.axis(screen.frame, "y").z - 1) <=
        1e-9,
      "screen faces +Z",
    );
    const front: number = maxZOf(scene.parts, "cabinet-front");
    // NCR's 244 mm behind the front of a shelf that stands 174 mm out.
    assert.ok(Math.abs(front - screen.frame.translation.z - 0.07) <= 1e-9);
  });

  // NCR's 381 mm screen diagonal.
  test("splits the screen's 15 in diagonal", (): void => {
    const screen = affordances.find(({ id }) => id === "face")!;
    const width: number = screen.width! * 1000;
    const depth: number = screen.depth! * 1000;
    assert.ok(Math.abs(width * width + depth * depth - 381 * 381) <= 0.5);
  });
});
