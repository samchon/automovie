import { qclose, vclose } from "@automovie/config";
import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { SceneBuild } from "../../scenes/data/SceneBuild";
import { sewnTrousers } from "../../scenes/data/sewnTrousers";
import { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { playgroundGarments } from "./playgroundGarments";

/** Round measures of an invented person, metres. */
const TAPE: Parameters<typeof sewnTrousers>[2] = {
  waist: 0.8, waistHeight: 1.05, hip: 1, waistToSeat: 0.2, crotchFront: 0.32, crotchBack: 0.38,
  glutealFurrow: 0.8, inseam: 0.76, thigh: 0.56, knee: 0.38, kneeHeight: 0.47, heel: 0.33,
};

/** A single loose piece, unlike any garment of the package. */
const PATCH: IAutoMovieGarmentDeclaration = {
  type: "garment", id: "patch", name: "patch", density: 0.3, seams: [],
  location: { file: "playgroundGarments.test.ts", line: 1, column: 1 },
  pieces: [{
    id: "square", grain: { x: 0, y: 1 },
    runs: [
      { id: "bottom", from: { x: 0, y: 0 }, allowance: 0, opening: "edge" },
      { id: "right", from: { x: 0.5, y: 0 }, allowance: 0, opening: "edge" },
      { id: "top", from: { x: 0.5, y: 0.5 }, allowance: 0, opening: "edge" },
      { id: "left", from: { x: 0, y: 0.5 }, allowance: 0, opening: "edge" },
    ],
  }],
};

function patch(subject: string, wearer: string): IPlaygroundComposition.IGarment {
  const { layer, material } = sewnTrousers(subject, wearer, TAPE);
  return { subject, wearer, layer: { ...layer, garment: PATCH }, band: { joint: "back", depth: 0.1 }, material };
}

/**
 * The declared garments of a composition become props that follow their wearers.
 *
 * Scenarios:
 *
 * 1. Two garments of one person are layers of one dressing in the order of the list,
 *    each with its own band, at the person's place.
 * 2. Two people in one pattern keep separate cuts and dressings.
 * 3. An object wears a garment on its own model.
 * 4. A garment whose wearer is absent is named, and the others stay.
 * 5. The scene's trousers follow the tape they are cut to.
 */
describe("playgroundGarments", (): void => {
  test("lays the garments of one person over each other in their order", (): void => {
    const worn = playgroundGarments({
      performers: [SceneBuild.person("ana", "f1", 1, -2, 90, [])],
      garments: [sewnTrousers("trousers", "ana", TAPE), patch("cape", "ana")],
    }, new Map());
    assert.ok(worn.success);
    assert.deepEqual(worn.value.map(({ id }) => id), ["trousers", "cape"]);
    const cloths = worn.value.map(({ frame, soft }) => {
      assert.ok(vclose(frame.position, { x: 1, y: 0, z: -2 }, 1e-12));
      assert.ok(qclose(frame.rotation, { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, 1e-12));
      assert.ok(soft?.type === "clothFollow" && soft.cloth.type === "layer");
      assert.equal(soft.wearer, "ana");
      return soft.cloth;
    });
    assert.deepEqual(cloths.map(({ layer }) => layer), ["trousers", "cape"]);
    assert.deepEqual(cloths.map(({ band }) => band), [{ joint: "hips" }, { joint: "back", depth: 0.1 }]);
    const [{ dressing }, { dressing: outer }] = cloths as [typeof cloths[0], typeof cloths[0]];
    assert.ok(dressing.type === "dressing");
    assert.equal(outer, dressing);
    assert.deepEqual(dressing.layers.map(({ id }) => id), ["trousers", "cape"]);
    assert.deepEqual(dressing.layers[1]!.garment, { ...PATCH, id: "cape.cut" });
  });

  test("keeps the same pattern on two people apart", (): void => {
    const worn = playgroundGarments({
      performers: [SceneBuild.person("ana", "f1", 0, 0, 0, []), SceneBuild.person("ben", "m1", 1, 0, 0, [])],
      garments: [patch("cape", "ana"), patch("shawl", "ben")],
    }, new Map());
    assert.ok(worn.success);
    const dressings = worn.value.map(({ soft }) => {
      assert.ok(soft?.type === "clothFollow" && soft.cloth.type === "layer" && soft.cloth.dressing.type === "dressing");
      return soft.cloth.dressing;
    });
    assert.equal(new Set(dressings.map(({ id }) => id)).size, 2);
    assert.deepEqual(dressings.map(({ layers }) => layers.map(({ garment }) => garment.id)), [["cape.cut"], ["shawl.cut"]]);
  });

  test("dresses a placed object", (): void => {
    const horse: IPlaygroundComposition.IObject = SceneBuild.stock("horse", "saddledHorse", 2, 3);
    const model: SceneArchetype.Model = SceneArchetype.model(horse);
    const worn = playgroundGarments(
      { performers: [], objects: [horse], garments: [patch("blanket", "horse")] },
      new Map([["horse", model]]),
    );
    assert.ok(worn.success);
    const [{ frame, soft }] = worn.value as [typeof worn.value[0]];
    assert.ok(vclose(frame.position, { x: 2, y: 0, z: 3 }, 1e-12));
    assert.ok(soft?.type === "clothFollow" && soft.cloth.type === "layer" && soft.cloth.dressing.type === "dressing");
    assert.equal(soft.cloth.dressing.wearer, model.declaration);
  });

  test("names a garment without its wearer and keeps the others", (): void => {
    const worn = playgroundGarments({
      performers: [SceneBuild.person("ana", "f1", 0, 0, 0, [])],
      garments: [patch("spare", "missing"), patch("cape", "ana")],
    }, new Map());
    assert.ok(!worn.success);
    assert.deepEqual(worn.value.map(({ id }) => id), ["cape"]);
    assert.deepEqual(worn.errors, [playgroundGarments.absent("spare", "missing")]);
  });

  test("cuts the scene's trousers to the tape", (): void => {
    const { layer } = sewnTrousers("trousers", "ana", TAPE);
    const longer = sewnTrousers("trousers", "ana", { ...TAPE, inseam: TAPE.inseam + 0.05 }).layer;
    assert.notDeepEqual(longer.garment, layer.garment);
    assert.deepEqual(layer.at, { x: 0, y: TAPE.waistHeight, z: 0 });
  });
});
