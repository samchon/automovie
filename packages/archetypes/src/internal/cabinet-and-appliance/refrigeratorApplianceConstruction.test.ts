import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeAppliance } from "../../architecture/AutoMovieArchetypeAppliance";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { refrigeratorApplianceConstruction } from "./refrigeratorApplianceConstruction";

// A 0.6 m wide, 1.51 m tall, 0.65 m deep fridge-freezer: the freezer is 87/302
// of the height, 0.435 m; the carcass is the depth less the 5 cm door and 4 cm
// handle, 0.56 m, inside 4 cm walls.
const FREEZER: number = 0.435;
const CARCASS: number = 0.56;

describe("refrigeratorApplianceConstruction", (): void => {
  test("stands the fridge's walls, roof and back over the freezer block", (): void => {
    const fridge = built();
    box(fridge.parts, "freezer", [0.6, FREEZER, CARCASS], { x: 0, y: FREEZER / 2, z: CARCASS / 2 });
    box(fridge.parts, "side-left", [0.04, 1.075, CARCASS], { x: 0.28, y: FREEZER + 1.075 / 2, z: CARCASS / 2 });
    box(fridge.parts, "side-right", [0.04, 1.075, CARCASS], { x: -0.28, y: FREEZER + 1.075 / 2, z: CARCASS / 2 });
    box(fridge.parts, "roof", [0.52, 0.04, CARCASS], { x: 0, y: 1.49, z: CARCASS / 2 });
    box(fridge.parts, "back", [0.52, 1.035, 0.04], { x: 0, y: FREEZER + 1.035 / 2, z: 0.02 });
  });

  test("steps four shelves evenly up the fridge's inside, a fifth of its clear height apart", (): void => {
    const fridge = built();
    const shelves: AutoMovieArchetypeAppliance.Affordance[] = ["shelf1", "shelf2", "shelf3", "shelf4"];
    shelves.forEach((id: AutoMovieArchetypeAppliance.Affordance, index: number): void => {
      const shelf = fridge.affordance(id);
      near(shelf.frame.translation, { x: 0, y: FREEZER + (1.035 * (index + 1)) / 5, z: 0.3 });
      rectangle(shelf.extent, 0.52, 0.52);
    });
  });

  test("hinges both doors a quarter turn on the +X edge and rides each handle bar on its door", (): void => {
    const fridge = built();
    for (const [door, handle, centre, grip] of [
      ["fridgeDoor", "fridgeHandle", (1.51 + FREEZER) / 2, 1.1],
      ["freezerDoor", "freezerHandle", FREEZER / 2, FREEZER],
    ] satisfies [AutoMovieArchetypeAppliance.Affordance, AutoMovieArchetypeAppliance.Affordance, number, number][]) {
      const hinge = fridge.affordance(door);
      near(hinge.frame.translation, { x: 0.3, y: centre, z: 0.61 });
      assert.equal(hinge.travel, 90);
      assert.deepEqual(hinge.parts, [`${door}-leaf`, `${handle}-bar`]);
      const bar = fridge.affordance(handle);
      near(bar.frame.translation, { x: -0.2875, y: grip, z: 0.6375 });
      assert.equal(bar.rides, door);
    }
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
    new AutoMovieArchetypeBuilder({ material: "composite", acoustic: "metal", name: "refrigerator", draw });
  refrigeratorApplianceConstruction(builder, { height: 1.51, width: 0.6, depth: 0.65, pullHeight: 1.1 });
  return builder.build(60);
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
