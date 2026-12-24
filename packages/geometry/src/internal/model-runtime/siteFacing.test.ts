import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieModelShape, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { rotateVector } from "../rotation/quaternion";
import { assembleTestModel } from "../test/model/assembleTestModel";
import { add } from "../vectors/vector3";

/** The patch over the faces of one body, with its middle and its normal in the frame of the model. */
function facing(shape: IAutoMovieModelShape, within: number, direction?: IAutoMovieVector3) {
  const { frame, surface } = assembleTestModel({
    id: "body", family: "body", name: "body", stands: false, dimensions: {},
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    parts: [{ id: "body", drawn: true, shape }], connections: [], joints: [], materials: [], images: [], fragments: [],
    lines: [], physics: null,
    sites: [{ id: "back", at: { part: "body" }, surface: { type: "facing", within, ...(direction && { direction }) } }],
  }).model.affordances[0]!;
  assert.ok(surface?.type === "patch" && surface.frame);
  return {
    outline: surface.outline,
    centre: add(frame.translation, rotateVector(frame.rotation, surface.frame.position)),
    normal: rotateVector(frame.rotation, rotateVector(surface.frame.rotation, { x: 0, y: 1, z: 0 })),
  };
}

const CUBE = { type: "box", width: 1, height: 1, depth: 1 } as const;

test("a site takes the one face of a box that looks along its direction", (): void => {
  const { centre, normal, outline } = facing(CUBE, 10);
  assert.ok(vclose(centre, { x: 0, y: 0.5, z: 0 }, 1e-14) && vclose(normal, { x: 0, y: 1, z: 0 }, 1e-14));
  assert.equal(outline.length, 4);
  for (const { x, z } of outline) assert.ok(nclose(Math.abs(x), 0.5, 1e-14) && nclose(Math.abs(z), 0.5, 1e-14));
});

test("two faces within the angle become one patch between them", (): void => {
  const { centre, normal } = facing(CUBE, 50, { x: 1, y: 1, z: 0 });
  assert.ok(vclose(centre, { x: 0.25, y: 0.25, z: 0 }, 1e-14));
  assert.ok(vclose(normal, { x: Math.SQRT1_2, y: Math.SQRT1_2, z: 0 }, 1e-14));
});

test("an angle that no face lies in and one that holds nothing are told", (): void => {
  assert.throws(() => facing(CUBE, 10, { x: 1, y: 1, z: 0 }));
  assert.throws(() => facing(CUBE, 0));
});
