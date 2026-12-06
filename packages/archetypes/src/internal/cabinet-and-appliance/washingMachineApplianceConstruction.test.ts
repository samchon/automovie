import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeAppliance } from "../../architecture/AutoMovieArchetypeAppliance";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { washingMachineApplianceConstruction } from "./washingMachineApplianceConstruction";

// A 0.6 m cube-fronted washer 0.85 m tall with a 0.3 m door: the door's centre
// sits the 15 cm panel and its own radius under the top, 0.55 m up, its ring
// spanning the 5 cm door plane in front of the 0.55 m body.
describe("washingMachineApplianceConstruction", (): void => {
  test("rings the door in the door plane and opens the drum's port behind it", (): void => {
    const washer = built();
    const ring: IAutoMovieModelPart | undefined = washer.parts.find((part): boolean => part.id === "door-ring");
    assert.ok(ring && ring.geometry.type === "primitive" && ring.geometry.shape.type === "cylinder");
    assert.equal(ring.geometry.shape.radius, 0.15);
    assert.ok(Math.abs(ring.geometry.shape.height - 0.05) <= 1e-12);
    near(ring.transform?.translation, { x: 0, y: 0.55, z: 0.575 });
    near(washer.affordance("drumAperture").frame.translation, { x: 0, y: 0.55, z: 0.55 });
    const dial: IAutoMovieModelPart | undefined = washer.parts.find((part): boolean => part.id === "dial");
    near(dial?.transform?.translation, { x: 0.2, y: 0.775, z: 0.565 });
  });

  test("swings the door the maker's 160 degrees from its -X edge, the handle riding it", (): void => {
    const washer = built();
    const door = washer.affordance("door");
    near(door.frame.translation, { x: -0.15, y: 0.55, z: 0.6 });
    assert.equal(door.travel, 160);
    assert.deepEqual(door.parts, ["door-ring", "door-handle"]);
    const handle = washer.affordance("doorHandle");
    near(handle.frame.translation, { x: 0.11, y: 0.55, z: 0.61 });
    assert.deepEqual([handle.length, handle.aperture, handle.rides], [0.1, 0.02, "door"]);
    const top = washer.affordance("top");
    near(top.frame.translation, { x: 0, y: 0.85, z: 0.3 });
    rectangle(top.extent, 0.6, 0.6);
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
    new AutoMovieArchetypeBuilder({ material: "composite", acoustic: "metal", name: "washing machine", draw });
  washingMachineApplianceConstruction(builder, { height: 0.85, width: 0.6, depth: 0.6, door: 0.3 });
  return builder.build(70);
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
