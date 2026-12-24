import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieModel, IAutoMovieModelProducts } from "@automovie/interface";

import { digestTestContent } from "../test/model/digestTestContent";
import type { ContentDemand } from "./ContentDemand";
import type { IModelRecord } from "./IModelRecord";
import { MODEL_CONTENTS } from "./MODEL_CONTENTS";
import { modelProduct } from "./modelProduct";
import { suppliedModel } from "./suppliedModel";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;
const UNIT = { x: 1, y: 1, z: 1 } as const;

/** A post of 2 m with an arm of 1 m on a hinge at its head. */
function crane(id: string, color: string, arm: number = 1): IAutoMovieModel {
  return {
    id, name: `The ${id}`, origin: "generated", skeleton: null, body: null, asset: null,
    materials: [{ id: "paint", name: "paint", baseColor: color }] as unknown as IAutoMovieModel["materials"],
    parts: [
      { id: "post", name: id, material: "paint", attachedBone: null,
        geometry: { type: "primitive", shape: { type: "box", width: 0.2, height: 2, depth: 0.2 } },
        transform: { translation: { x: 0, y: 1, z: 0 }, rotation: IDENTITY, scale: UNIT } },
      { id: "arm", name: id, material: "paint", attachedBone: null,
        geometry: { type: "primitive", shape: { type: "box", width: arm, height: 0.1, depth: 0.1 } },
        transform: { translation: { x: arm / 2, y: 2, z: 0 }, rotation: IDENTITY, scale: UNIT } },
    ],
    entity: {
      id, profile: null, sites: [], slots: [], effectors: [],
      rig: { id, bones: [
        { bone: "root", parent: null, joint: { type: "fixed" },
          rest: { translation: { x: 0, y: 0, z: 0 }, rotation: IDENTITY, scale: UNIT } },
        { bone: "swing", parent: "root", joint: { type: "continuous", axis: { x: 0, y: 1, z: 0 } },
          rest: { translation: { x: 0, y: 2, z: 0 }, rotation: IDENTITY, scale: UNIT } },
      ] },
      bodies: [
        { link: "root", parts: ["post"], shapes: [], body: null },
        { link: "swing", parts: ["arm"], shapes: [], body: null },
      ],
    },
  };
}

const TYPES = Object.keys(MODEL_CONTENTS) as ContentDemand["type"][];
const record = (model: IAutoMovieModel): IModelRecord => suppliedModel(model, undefined, digestTestContent);

test("models that differ in id, name and colour alone have equal content", () => {
  const left: IModelRecord = record(crane("left", "#ff0000"));
  const right: IModelRecord = record(crane("right", "#0000ff"));
  for (const type of TYPES) assert.deepEqual(MODEL_CONTENTS[type](left), MODEL_CONTENTS[type](right), type);
});

test("a content changes with what its product reads and stands through the rest", () => {
  const short: IModelRecord = record(crane("left", "#ff0000"));
  const long: IModelRecord = record(crane("left", "#ff0000", 1.5));
  assert.notDeepEqual(MODEL_CONTENTS.restExtent(short), MODEL_CONTENTS.restExtent(long));
  // A longer arm hangs on the same hinge.
  assert.deepEqual(MODEL_CONTENTS.drivenParts(short), MODEL_CONTENTS.drivenParts(long));
  assert.deepEqual(MODEL_CONTENTS.restLinks(short), MODEL_CONTENTS.restLinks(long));
});

test("the products of a content are those of its model", () => {
  const own: IModelRecord = record(crane("left", "#ff0000"));
  assert.deepEqual(modelProduct(own, { type: "drivenParts" }), { swing: ["arm"] });
  // The post begins at the ground and reaches 0.1 m to each side; the arm lies about 2 m up.
  const { min, max } = modelProduct(own, { type: "restExtent" }) as IAutoMovieModelProducts.IExtent;
  for (const [value, expected] of [[min.x, -0.1], [min.y, 0], [min.z, -0.1], [max.x, 1], [max.y, 2.05], [max.z, 0.1]] as const)
    assert.ok(Math.abs(value - expected) <= 1e-12, `${value} against ${expected}`);
  const links = modelProduct(own, { type: "restLinks" }) as NonNullable<IAutoMovieModelProducts["restLinks"]>;
  assert.deepEqual(links["swing"]!.position, { x: 0, y: 2, z: 0 });
  // A crane declares no running gear, which is an answer and no fault.
  assert.equal(modelProduct(own, { type: "runningGear" }), null);
});
