import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeSanitary } from "../../architecture/AutoMovieArchetypeSanitary";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { bathtubSanitaryConstruction } from "./bathtubSanitaryConstruction";
import type { SanitaryConstructionDrawn } from "./SanitaryConstructionDrawn";

// A 1.5 m by 0.8 m bath, rim 0.5 m, water 0.3 m deep in a 1.2 m by 0.6 m well:
// the floor 0.2 m up, the end walls 0.15 m and the side walls 0.1 m thick.
const DRAWN: SanitaryConstructionDrawn = { rim: 0.5, length: 1.5, width: 0.8, waterDepth: 0.3, wellLength: 1.2, wellWidth: 0.6 };

describe("bathtubSanitaryConstruction", (): void => {
  test("lays the floor slab at the water depth under the rim and walls the well on four sides", (): void => {
    const bath = built();
    box(bath.parts, "floor", [1.5, 0.2, 0.8], { x: 0, y: 0.1, z: 0.4 });
    box(bath.parts, "back", [1.5, 0.3, 0.1], { x: 0, y: 0.35, z: 0.05 });
    box(bath.parts, "apron", [1.5, 0.3, 0.1], { x: 0, y: 0.35, z: 0.75 });
    box(bath.parts, "end-left", [0.15, 0.3, 0.6], { x: 0.675, y: 0.35, z: 0.4 });
    box(bath.parts, "end-right", [0.15, 0.3, 0.6], { x: -0.675, y: 0.35, z: 0.4 });
  });

  test("steps in over the apron's top and sits the bather on the well floor against the -X end", (): void => {
    const bath = built();
    near(bath.affordance("edge").frame.translation, { x: 0, y: 0.5, z: 0.8 });
    const top = bath.affordance("top");
    near(top.frame.translation, { x: 0, y: 0.5, z: 0.75 });
    sizes([top.width, top.depth], [1.5, 0.1]);
    const bottom = bath.affordance("bottom");
    near(bottom.frame.translation, { x: 0, y: 0.2, z: 0.4 });
    sizes([bottom.width, bottom.depth], [1.2, 0.6]);
    const seat = bath.affordance("seat");
    near(seat.frame.translation, { x: 0, y: 0.2, z: 0.4 });
    sizes([seat.depth, seat.width, seat.back], [0.6, 0.6, 0.3]);
    near(bath.affordance("backrest").frame.translation, { x: -0.6, y: 0.35, z: 0.4 });
  });
});

function built(): AutoMovieArchetype<AutoMovieArchetypeSanitary.Affordance, AutoMovieArchetypeSanitary.Dimension> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeSanitary.Dimension> = new AutoMovieArchetypeDrawSession(
    "sanitary",
    AutoMovieArchetypeSanitary.UNITS,
    1,
    {},
  );
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeSanitary.Affordance, AutoMovieArchetypeSanitary.Dimension> =
    new AutoMovieArchetypeBuilder({ material: "ceramic", name: "bathtub", draw });
  bathtubSanitaryConstruction(builder, DRAWN);
  return builder.build(100);
}

function box(parts: readonly IAutoMovieModelPart[], id: string, sides: readonly [number, number, number], centre: IAutoMovieVector3): void {
  const part: IAutoMovieModelPart | undefined = parts.find((candidate): boolean => candidate.id === id);
  assert.ok(part && part.geometry.type === "primitive" && part.geometry.shape.type === "box", id);
  const { width, height, depth } = part.geometry.shape;
  [width, height, depth].forEach((got: number, axis: number): void =>
    assert.ok(Math.abs(got - (sides[axis] ?? NaN)) <= 1e-12, `${id}: ${got}, ${sides[axis]} expected`),
  );
  near(part.transform?.translation, centre);
}

function sizes(actual: readonly (number | undefined)[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  expected.forEach((wanted: number, index: number): void => {
    const got: number = actual[index] ?? NaN;
    assert.ok(Math.abs(got - wanted) <= 1e-12, `${got}, ${wanted} expected`);
  });
}

function near(actual: IAutoMovieVector3 | undefined, expected: IAutoMovieVector3): void {
  assert.ok(
    actual !== undefined && vclose(actual, expected, 1e-12),
    `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
  );
}
