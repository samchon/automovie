import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { StorageConstructionBuilder } from "./StorageConstructionBuilder";
import { STORAGE_UNITS } from "./STORAGE_UNITS";
import { wardrobeStorageConstruction } from "./wardrobeStorageConstruction";

function near(actual: IAutoMovieVector3 | undefined, expected: IAutoMovieVector3): void {
  assert.ok(
    actual !== undefined && Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)}, ${JSON.stringify(expected)} expected`,
  );
}

/** A 1 m wide, 2 m tall, 0.6 m deep wardrobe pulled at 1.1 m, its doors swinging 110 degrees. */
function built() {
  const builder: StorageConstructionBuilder = new AutoMovieArchetypeBuilder({
    material: "wood",
    name: "wardrobe",
    draw: new AutoMovieArchetypeDrawSession("storage", STORAGE_UNITS, undefined),
  });
  wardrobeStorageConstruction(builder, { width: 1, height: 2, depth: 0.6, pullHeight: 1.1, swing: 110 });
  return builder.build(60);
}

function box(parts: readonly IAutoMovieModelPart[], id: string, sides: [number, number, number], centre: IAutoMovieVector3): void {
  const part: IAutoMovieModelPart | undefined = parts.find((candidate) => candidate.id === id);
  assert.ok(part?.geometry.type === "primitive" && part.geometry.shape.type === "box", id);
  const { width, height, depth } = part.geometry.shape;
  near({ x: width, y: height, z: depth }, { x: sides[0], y: sides[1], z: sides[2] });
  near(part.transform?.translation, centre);
}

test("sets the carcass behind two half-width doors in the front plane", (): void => {
  const { parts } = built();
  box(parts, "carcass", [1, 2, 0.58], { x: 0, y: 1, z: -0.01 });
  box(parts, "door-left", [0.5, 2, 0.02], { x: 0.25, y: 1, z: 0.29 });
  box(parts, "door-right", [0.5, 2, 0.02], { x: -0.25, y: 1, z: 0.29 });
});

test("hinges each door on its outer edge at the pull height, swinging it and its pull the drawn travel", (): void => {
  const wardrobe = built();
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] satisfies ["left" | "right", number][]) {
    const hinge = wardrobe.affordance(`${side}Door`);
    near(hinge.frame.translation, { x: sign * 0.5, y: 1.1, z: 0.3 });
    // The hinge axis is the frame's +Y: up on the left, down on the right, so both open outward.
    near(AutoMovieEngineQuaternion.rotateVector(hinge.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: sign, z: 0 });
    near(AutoMovieEngineQuaternion.rotateVector(hinge.frame.rotation, { x: 1, y: 0, z: 0 }), { x: -sign, y: 0, z: 0 });
    assert.deepEqual([hinge.travel, hinge.parts], [110, [`door-${side}`, `pull-${side}`]]);
  }
});

test("stands each 12 cm bar pull 4 cm in from the meeting edge, proud of the door and riding it", (): void => {
  const pull = built().affordance("rightPull");
  near(pull.frame.translation, { x: -0.04, y: 1.1, z: 0.312 });
  assert.deepEqual([pull.grip, pull.aperture, pull.length, pull.rides], ["power", 0.012, 0.12, "rightDoor"]);
});
