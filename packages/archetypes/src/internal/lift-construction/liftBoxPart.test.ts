import type { IAutoMovieModel } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { liftBoxPart } from "./liftBoxPart";

const CAR: IAutoMovieModel = {
  id: "car",
  name: null,
  origin: "generated",
  parts: [
    {
      id: "leaf",
      name: null,
      material: null,
      attachedBone: null,
      transform: AutoMovieArchetypeFrame.upright({ x: 0.2, y: 1, z: 0.6 }),
      geometry: { type: "primitive", shape: { type: "box", width: 0.5, height: 2, depth: 0.04 } },
    },
    {
      id: "loose",
      name: null,
      material: null,
      attachedBone: null,
      transform: null,
      geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } },
    },
    {
      id: "rail",
      name: null,
      material: null,
      attachedBone: null,
      transform: AutoMovieArchetypeFrame.upright({ x: 0, y: 0, z: 0 }),
      geometry: { type: "primitive", shape: { type: "sphere", radius: 0.01 } },
    },
  ],
  skeleton: null,
  body: null,
  materials: [],
  asset: null,
};

test("returns the named positioned box part with its sides and placement", (): void => {
  const part = liftBoxPart(CAR, "leaf");
  assert.deepEqual(part.geometry.shape, { type: "box", width: 0.5, height: 2, depth: 0.04 });
  assert.deepEqual(part.transform.translation, { x: 0.2, y: 1, z: 0.6 });
});

test("refuses a missing, unplaced or non-box part", (): void => {
  for (const id of ["none", "loose", "rail"])
    assert.throws(() => liftBoxPart(CAR, id), new RegExp(`^Error: The lift car must supply the positioned box part ${id}\\.$`));
});
