import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeAppliance } from "../../architecture/AutoMovieArchetypeAppliance";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { cookerApplianceConstruction } from "./cookerApplianceConstruction";

// A 60 cm cooker 90 cm high and 60 cm deep: a 55 cm body behind the 5 cm door
// plane, a 10 cm fascia over a 70 cm oven door over a 10 cm plinth.
describe("cookerApplianceConstruction", (): void => {
  test("fronts the body with fascia, oven door and plinth in the door plane", (): void => {
    const cooker = built();
    box(cooker.parts, "body", [0.6, 0.9, 0.55], { x: 0, y: 0.45, z: 0.275 });
    box(cooker.parts, "fascia", [0.6, 0.1, 0.05], { x: 0, y: 0.85, z: 0.575 });
    box(cooker.parts, "oven-door", [0.6, 0.7, 0.05], { x: 0, y: 0.45, z: 0.575 });
    box(cooker.parts, "plinth", [0.6, 0.1, 0.05], { x: 0, y: 0.05, z: 0.575 });
  });

  test("stacks on the hob over the body and on each of its four zones, two front and two back", (): void => {
    const cooker = built();
    const top = cooker.affordance("top");
    near(top.frame.translation, { x: 0, y: 0.9, z: 0.275 });
    rectangle(top.extent, 0.6, 0.55);
    for (const [id, x, z, diameter] of [
      ["zone1", -0.15, 0.4125, 0.145],
      ["zone2", 0.15, 0.4125, 0.145],
      ["zone3", -0.15, 0.1375, 0.18],
      ["zone4", 0.15, 0.1375, 0.21],
    ] satisfies [AutoMovieArchetypeAppliance.Affordance, number, number, number][]) {
      const zone = cooker.affordance(id);
      near(zone.frame.translation, { x, y: 0.9, z });
      rectangle(zone.extent, diameter, diameter);
    }
  });

  test("spaces the four knobs a fifth of the width apart across the fascia", (): void => {
    const cooker = built();
    [-0.18, -0.06, 0.06, 0.18].forEach((x: number, index: number): void => {
      const knob: IAutoMovieModelPart | undefined = cooker.parts.find((part): boolean => part.id === `knob-${index + 1}`);
      near(knob?.transform?.translation, { x, y: 0.85, z: 0.6125 });
    });
  });
});

function built(): AutoMovieArchetype<AutoMovieArchetypeAppliance.Affordance, AutoMovieArchetypeAppliance.Dimension> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeAppliance.Dimension> = new AutoMovieArchetypeDrawSession(
    "appliance",
    AutoMovieArchetypeAppliance.UNITS,
    1,
    {},
  );
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeAppliance.Affordance, AutoMovieArchetypeAppliance.Dimension> =
    new AutoMovieArchetypeBuilder({ material: "composite", acoustic: "metal", name: "cooker", draw });
  cookerApplianceConstruction(builder, { height: 0.9, width: 0.6, depth: 0.6 });
  return builder.build(45);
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

/** A level surface's corners, a width along X by a depth along Z about its frame. */
function rectangle(actual: readonly IAutoMovieVector3[] | null, width: number, depth: number): void {
  assert.equal(actual?.length, 4);
  [
    { x: -width / 2, y: 0, z: -depth / 2 },
    { x: width / 2, y: 0, z: -depth / 2 },
    { x: width / 2, y: 0, z: depth / 2 },
    { x: -width / 2, y: 0, z: depth / 2 },
  ].forEach((corner: IAutoMovieVector3, index: number): void => near(actual?.[index], corner));
}

function near(actual: IAutoMovieVector3 | undefined, expected: IAutoMovieVector3): void {
  assert.ok(
    actual !== undefined && vclose(actual, expected, 1e-12),
    `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
  );
}
