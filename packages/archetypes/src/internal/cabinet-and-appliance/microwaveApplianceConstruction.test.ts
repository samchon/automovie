import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeAppliance } from "../../architecture/AutoMovieArchetypeAppliance";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { microwaveApplianceConstruction } from "./microwaveApplianceConstruction";

// A 0.5 by 0.3 by 0.4 m oven round a 0.3 by 0.2 by 0.3 m cavity: 5 cm walls,
// a 5 cm door and back, and a 15 cm control panel on the +X side.
describe("microwaveApplianceConstruction", (): void => {
  test("walls the cavity on five sides and fills the rest of the box with the panel", (): void => {
    const oven = built();
    box(oven.parts, "bottom", [0.35, 0.05, 0.35], { x: -0.075, y: 0.025, z: 0.175 });
    box(oven.parts, "roof", [0.35, 0.05, 0.35], { x: -0.075, y: 0.275, z: 0.175 });
    box(oven.parts, "side", [0.05, 0.2, 0.35], { x: -0.225, y: 0.15, z: 0.175 });
    box(oven.parts, "back", [0.3, 0.2, 0.05], { x: -0.05, y: 0.15, z: 0.025 });
    box(oven.parts, "panel", [0.15, 0.3, 0.4], { x: 0.175, y: 0.15, z: 0.2 });
    box(oven.parts, "door-leaf", [0.35, 0.3, 0.05], { x: -0.075, y: 0.15, z: 0.375 });
    // Every solid together is the outer box less the cavity.
    const volume: number = oven.parts.reduce((sum: number, part: IAutoMovieModelPart): number => {
      if (part.geometry.type !== "primitive" || part.geometry.shape.type !== "box") return sum;
      return sum + part.geometry.shape.width * part.geometry.shape.height * part.geometry.shape.depth;
    }, 0);
    assert.ok(Math.abs(volume - (0.5 * 0.3 * 0.4 - 0.3 * 0.2 * 0.3)) <= 1e-12, `${volume}`);
  });

  test("hinges the door at the -X front edge and stacks on the cavity floor and the roof", (): void => {
    const oven = built();
    const door = oven.affordance("door");
    near(door.frame.translation, { x: -0.25, y: 0.15, z: 0.4 });
    assert.deepEqual(door.parts, ["door-leaf"]);
    const floor = oven.affordance("floor");
    near(floor.frame.translation, { x: -0.05, y: 0.05, z: 0.2 });
    rectangle(floor.extent, 0.3, 0.3);
    const top = oven.affordance("top");
    near(top.frame.translation, { x: 0, y: 0.3, z: 0.2 });
    rectangle(top.extent, 0.5, 0.4);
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
    new AutoMovieArchetypeBuilder({ material: "composite", acoustic: "metal", name: "microwave", draw });
  microwaveApplianceConstruction(builder, { height: 0.3, width: 0.5, depth: 0.4, cavityHeight: 0.2, cavityWidth: 0.3, cavityDepth: 0.3 });
  return builder.build(15);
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
