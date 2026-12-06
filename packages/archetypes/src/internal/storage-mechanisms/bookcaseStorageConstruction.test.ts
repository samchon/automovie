import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { StorageConstructionBuilder } from "./StorageConstructionBuilder";
import { STORAGE_UNITS } from "./STORAGE_UNITS";
import { bookcaseStorageConstruction } from "./bookcaseStorageConstruction";

function near(actual: IAutoMovieVector3 | undefined, expected: IAutoMovieVector3): void {
  assert.ok(
    actual !== undefined && Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)}, ${JSON.stringify(expected)} expected`,
  );
}

/** A BILLY case, 0.8 m wide, 2.02 m tall and 0.28 m deep, of 2 cm panels. */
function built() {
  const builder: StorageConstructionBuilder = new AutoMovieArchetypeBuilder({
    material: "wood",
    name: "bookcase",
    draw: new AutoMovieArchetypeDrawSession("storage", STORAGE_UNITS, undefined),
  });
  bookcaseStorageConstruction(builder, { width: 0.8, height: 2.02, depth: 0.28 });
  return builder.build(30);
}

function box(parts: readonly IAutoMovieModelPart[], id: string, sides: [number, number, number], centre: IAutoMovieVector3): void {
  const part: IAutoMovieModelPart | undefined = parts.find((candidate) => candidate.id === id);
  assert.ok(part?.geometry.type === "primitive" && part.geometry.shape.type === "box", id);
  const { width, height, depth } = part.geometry.shape;
  near({ x: width, y: height, z: depth }, { x: sides[0], y: sides[1], z: sides[2] });
  near(part.transform?.translation, centre);
}

test("stands the sides at the full height and depth, and the back, plinth and roof between them", (): void => {
  const { parts } = built();
  box(parts, "side-left", [0.02, 2.02, 0.28], { x: 0.39, y: 1.01, z: 0 });
  box(parts, "side-right", [0.02, 2.02, 0.28], { x: -0.39, y: 1.01, z: 0 });
  box(parts, "back", [0.76, 2.02, 0.02], { x: 0, y: 1.01, z: -0.13 });
  // The plinth and roof stop at the back panel: 0.26 m deep, centred 1 cm forward.
  box(parts, "plinth", [0.76, 0.12, 0.26], { x: 0, y: 0.06, z: 0.01 });
  box(parts, "roof", [0.76, 0.02, 0.26], { x: 0, y: 2.01, z: 0.01 });
});

test("steps five shelves a sixth of the height apart, each topped by a stack surface over its inner span", (): void => {
  const bookcase = built();
  for (let k: number = 1; k <= 5; ++k) {
    const y: number = (2.02 * k) / 6;
    box(bookcase.parts, `shelf-${k}`, [0.76, 0.02, 0.26], { x: 0, y: y - 0.01, z: 0.01 });
  }
  assert.equal(bookcase.parts.some(({ id }) => id === "shelf-6"), false);
  const third = bookcase.affordance("shelf3");
  near(third.frame.translation, { x: 0, y: 1.01, z: 0.01 });
  [
    { x: -0.38, y: 0, z: -0.13 },
    { x: 0.38, y: 0, z: -0.13 },
    { x: 0.38, y: 0, z: 0.13 },
    { x: -0.38, y: 0, z: 0.13 },
  ].forEach((corner: IAutoMovieVector3, index: number): void => near(third.extent?.[index], corner));
});
