import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { StorageConstructionBuilder } from "./StorageConstructionBuilder";
import { STORAGE_UNITS } from "./STORAGE_UNITS";
import { lockerStorageConstruction } from "./lockerStorageConstruction";

function near(actual: IAutoMovieVector3 | undefined, expected: IAutoMovieVector3): void {
  assert.ok(
    actual !== undefined && Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)}, ${JSON.stringify(expected)} expected`,
  );
}

function box(parts: readonly IAutoMovieModelPart[], id: string, sides: IAutoMovieVector3, centre: IAutoMovieVector3): void {
  const part: IAutoMovieModelPart | undefined = parts.find((candidate) => candidate.id === id);
  assert.ok(part?.geometry.type === "primitive" && part.geometry.shape.type === "box", id);
  const { width, height, depth } = part.geometry.shape;
  near({ x: width, y: height, z: depth }, sides);
  near(part.transform?.translation, centre);
}

/** A 0.4 m wide, 0.5 m deep locker standing 1.8 m tall on 0.15 m legs. */
const LOCKER = (() => {
  const builder: StorageConstructionBuilder = new AutoMovieArchetypeBuilder({
    material: "steel",
    name: "locker",
    draw: new AutoMovieArchetypeDrawSession("storage", STORAGE_UNITS, undefined),
  });
  lockerStorageConstruction(builder, { width: 0.4, depth: 0.5, legs: 0.15, height: 1.8 });
  return builder.build(30);
})();

test("stands the body on four legs set 1.5 cm in from each corner", (): void => {
  box(LOCKER.parts, "leg-1", { x: 0.03, y: 0.15, z: 0.03 }, { x: 0.185, y: 0.075, z: 0.235 });
  box(LOCKER.parts, "leg-4", { x: 0.03, y: 0.15, z: 0.03 }, { x: -0.185, y: 0.075, z: -0.235 });
});

test("closes the body with 2 cm sides, back, bottom and roof behind the door", (): void => {
  // The body runs the depth less the door's panel: 0.48 m from the back at -0.25 m.
  box(LOCKER.parts, "side-left", { x: 0.02, y: 1.8, z: 0.48 }, { x: 0.19, y: 1.05, z: -0.01 });
  box(LOCKER.parts, "side-right", { x: 0.02, y: 1.8, z: 0.48 }, { x: -0.19, y: 1.05, z: -0.01 });
  box(LOCKER.parts, "back", { x: 0.36, y: 1.8, z: 0.02 }, { x: 0, y: 1.05, z: -0.24 });
  box(LOCKER.parts, "bottom", { x: 0.36, y: 0.02, z: 0.46 }, { x: 0, y: 0.16, z: 0 });
  box(LOCKER.parts, "roof", { x: 0.36, y: 0.02, z: 0.46 }, { x: 0, y: 1.94, z: 0 });
});

test("offers the hat shelf's top 48 in above the locker's bottom", (): void => {
  const top: number = 0.15 + 48 * 0.0254;
  box(LOCKER.parts, "shelf", { x: 0.36, y: 0.02, z: 0.46 }, { x: 0, y: top - 0.01, z: 0 });
  const shelf = LOCKER.affordance("shelf1");
  assert.equal(shelf.kind, "stack-top");
  near(shelf.frame.translation, { x: 0, y: top, z: 0 });
});

test("hangs the door on its -X edge at the front face, stating no travel", (): void => {
  box(LOCKER.parts, "door", { x: 0.4, y: 1.8, z: 0.02 }, { x: 0, y: 1.05, z: 0.24 });
  const door = LOCKER.affordance("door");
  assert.deepEqual([door.kind, door.travel, door.parts], ["hinge", undefined, ["door"]]);
  near(door.frame.translation, { x: -0.2, y: 1.05, z: 0.25 });
});
