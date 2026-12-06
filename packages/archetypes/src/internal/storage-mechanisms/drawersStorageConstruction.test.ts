import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IStorageConstructionDrawersEntry } from "./IStorageConstructionDrawersEntry";
import type { StorageConstructionBuilder } from "./StorageConstructionBuilder";
import { STORAGE_UNITS } from "./STORAGE_UNITS";
import { drawersStorageConstruction } from "./drawersStorageConstruction";

function near(actual: IAutoMovieVector3 | undefined, expected: IAutoMovieVector3): void {
  assert.ok(
    actual !== undefined && Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)}, ${JSON.stringify(expected)} expected`,
  );
}

/** A 0.9 m cube-fronted case 0.5 m deep whose drawers run 0.35 m. */
function built(make: IStorageConstructionDrawersEntry) {
  const builder: StorageConstructionBuilder = new AutoMovieArchetypeBuilder({
    material: "wood",
    name: "drawers",
    draw: new AutoMovieArchetypeDrawSession("storage", STORAGE_UNITS, undefined),
  });
  drawersStorageConstruction(builder, { width: 0.9, height: 0.9, depth: 0.5, travel: 0.35 }, make);
  return builder.build(40);
}

function box(parts: readonly IAutoMovieModelPart[], id: string, sides: [number, number, number], centre: IAutoMovieVector3): void {
  const part: IAutoMovieModelPart | undefined = parts.find((candidate) => candidate.id === id);
  assert.ok(part?.geometry.type === "primitive" && part.geometry.shape.type === "box", id);
  const { width, height, depth } = part.geometry.shape;
  near({ x: width, y: height, z: depth }, { x: sides[0], y: sides[1], z: sides[2] });
  near(part.transform?.translation, centre);
}

test("stacks the drawers in equal bands, each box running 45 cm back behind its front", (): void => {
  const { parts } = built({ count: 3, pulls: true, color: "#9b7a55" });
  box(parts, "carcass", [0.9, 0.9, 0.48], { x: 0, y: 0.45, z: -0.01 });
  [0.15, 0.45, 0.75].forEach((y: number, index: number): void => {
    // A 0.3 m band less 6 cm of runners and clearance; the box runs the depth less the panel and 3 cm.
    box(parts, `box-${index + 1}`, [0.84, 0.24, 0.45], { x: 0, y, z: 0.005 });
    box(parts, `front-${index + 1}`, [0.88, 0.28, 0.02], { x: 0, y, z: 0.24 });
  });
});

test("slides each pulled drawer from its pull's plane, carrying its front, pull and box", (): void => {
  const chest = built({ count: 3, pulls: true, color: "#9b7a55" });
  const drawer = chest.affordance("drawer2");
  near(drawer.frame.translation, { x: 0, y: 0.45, z: 0.262 });
  assert.deepEqual([drawer.travel, drawer.parts], [0.35, ["front-2", "pull-2", "box-2"]]);
  const pull = chest.affordance("pull2");
  assert.deepEqual([pull.grip, pull.aperture, pull.length, pull.rides], ["power", 0.012, 0.12, "drawer2"]);
});

test("slides a drawer without pulls from its front face, with no pull part or handle", (): void => {
  const cabinet = built({ count: 4, pulls: false, color: "#8a9096" });
  const drawer = cabinet.affordance("drawer1");
  near(drawer.frame.translation, { x: 0, y: 0.1125, z: 0.25 });
  assert.deepEqual(drawer.parts, ["front-1", "box-1"]);
  assert.equal(cabinet.parts.some(({ id }) => id.startsWith("pull-")), false);
  assert.equal(cabinet.affordances.some(({ id }) => id.startsWith("pull")), false);
});
