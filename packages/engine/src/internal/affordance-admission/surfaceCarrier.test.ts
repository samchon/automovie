import type { IAutoMovieAffordance, IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { surfaceCarrier } from "./surfaceCarrier";

const affordance = (value: object): IAutoMovieAffordance => value as IAutoMovieAffordance;
const part = (id: string, over: object = {}): IAutoMovieModelPart =>
  ({ id, attachedBone: null, geometry: { type: "box" }, ...over }) as unknown as IAutoMovieModelPart;

const deck = affordance({ id: "deck", kind: "surface", rides: "lid" });
const lid = affordance({ id: "lid", kind: "hinge", parts: ["panel"] });
const panel = part("panel");

describe("surfaceCarrier", (): void => {
  test("a riding surface is carried by its joint's only mounted rigid part", (): void => {
    assert.equal(surfaceCarrier(deck, [lid], [panel]), panel);
  });

  test("an explicit material part chooses among several mounted parts", (): void => {
    const pair = affordance({ id: "lid", kind: "hinge", parts: ["panel", "frame"] });
    const frame = part("frame");
    assert.equal(surfaceCarrier(deck, [pair], [panel, frame]), undefined);
    assert.equal(surfaceCarrier(affordance({ ...deck, materialPart: "frame" }), [pair], [panel, frame]), frame);
  });

  test("a non-surface or a surface that rides nothing has no carrier", (): void => {
    assert.equal(surfaceCarrier(lid, [lid], [panel]), undefined);
    assert.equal(surfaceCarrier(affordance({ id: "deck", kind: "surface" }), [lid], [panel]), undefined);
  });

  test("the ridden joint must be one articulation", (): void => {
    assert.equal(surfaceCarrier(deck, [lid, lid], [panel]), undefined);
    assert.equal(surfaceCarrier(deck, [affordance({ id: "lid", kind: "seat", parts: ["panel"] })], [panel]), undefined);
    assert.equal(surfaceCarrier(deck, null, [panel]), undefined);
  });

  test("the chosen part must be mounted, unique and rigid", (): void => {
    assert.equal(surfaceCarrier(affordance({ ...deck, materialPart: "other" }), [lid], [panel, part("other")]), undefined);
    assert.equal(surfaceCarrier(deck, [lid], [panel, panel]), undefined);
    assert.equal(surfaceCarrier(deck, [lid], [part("panel", { attachedBone: "hips" })]), undefined);
    const mesh = (skin: unknown, targets: unknown[] | undefined) => part("panel", { geometry: { type: "mesh", mesh: { skin, targets } } });
    assert.equal(surfaceCarrier(deck, [lid], [mesh({}, undefined)]), undefined);
    assert.equal(surfaceCarrier(deck, [lid], [mesh(null, [{}])]), undefined);
    assert.equal(surfaceCarrier(deck, [lid], [mesh(null, [])]) !== undefined, true);
  });
});
