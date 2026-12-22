import { vclose } from "@automovie/config";
import { AutoMovieGeometryBoneIndex as Index, AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMovieMotionFrameTarget as Target,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IStrikeLocator } from "../human-strike/IStrikeLocator";
import { prepareAgainst, resolveAgainst } from "./resolveAgainst";

const zero: Vector = { x: 0, y: 0, z: 0 };
const origin: Frame = { position: zero, rotation: { ...zero, w: 1 } };
const row: Reader.IAction = {
  performer: "a", action: "block", program: "defend", occurrence: { root: "defend", path: ["block"], iterations: [] },
  role: null, overlay: null, entry: 0, interval: { start: 0, end: 2 }, entryBase: "standing", exitBase: "standing",
  defaults: [], variations: [], requested: undefined, decisive: null, events: [], instants: [],
};
const locator: IStrikeLocator = { row, tool: { prop: "sword", side: "right", from: "guard", tip: "end" } };
const target: Extract<Target, { type: "against" }> = {
  type: "against", part: "wielded", against: { performer: "a", action: "block" },
};
const hold: Reader.ICustody = { interval: row.interval, prop: "sword", carrier: "a",
  site: "gripRight", bone: "rightHand", moving: false, frame: origin };
const bones: IAutoMovieResolvedBone[] = [];
bones[Index.chest] = { bone: "chest", worldPosition: { ...zero, y: 1 },
  localRotation: origin.rotation, worldRotation: origin.rotation };
const owner: Reader.ISubject = {
  id: "b", root: { position: zero, rotation: { x: 0.5, y: 0.5, z: 0.5, w: 0.5 } },
  bones, placement: null, frames: [], motion: null, clinical: null, polygon: null, velocity: null,
  angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null, surfaces: [], bindings: [],
};
// Roundoff in the quarter-turn quaternion and two metre-scale rigid products.
const precision: number = 32 * Number.EPSILON;

function context(): IGoalContext {
  return {
    actors: new Set(["a", "b"]), driven: new Map(), declarations: new Map(), terminal: 3,
    custody: [hold], base: () => undefined,
    rigs: new Map([["b", { parents: new Map(), sites: new Map([
      ["sternum", { bone: "chest", frame: { ...origin, position: { ...zero, z: 0.25 } } }],
    ]) }]]),
    props: {
      declarations: [], sites: new Map([["sword", new Map([
        ["guard", { ...origin, position: { ...zero, z: 1 } }],
        ["end", { ...origin, position: { ...zero, z: 3 } }],
      ])]]),
      carrier(id, site, instant) {
        assert.equal(id, "sword");
        assert.equal(site, undefined);
        return { position: { ...zero, x: instant.filmSecond }, rotation: { ...zero, y: 1, w: 0 } };
      },
    },
  };
}

test("a live parry follows the held line in either time order with the requester's floor heading", () => {
  const ctx: IGoalContext = context();
  let bindings: number = 0;
  const bound = prepareAgainst(ctx, target, owner.id, [{
    ...locator, get tool() { ++bindings; return locator.tool; },
  }]);
  assert.ok(bound.success);
  const count: number = bindings;
  for (const filmSecond of [1, 0, 1.5, 1]) {
    const result = bound.value({ filmSecond }, owner);
    assert.ok(result.success);
    assert.ok(vclose(result.value.position, { x: filmSecond, y: 0, z: -2 }, precision));
    assert.ok(vclose(Q.rotateVector(result.value.rotation, { ...zero, z: 1 }), { ...zero, x: 1 }, precision));
    assert.ok(vclose(Q.rotateVector(result.value.rotation, { ...zero, y: 1 }), { ...zero, y: 1 }, precision));
  }
  assert.equal(bindings, count);
  assert.ok(bound.value({ filmSecond: 2, side: "left" }, owner).success);
  assert.ok(!bound.value({ filmSecond: 2 }, owner).success);
});

test("the grip and tip are separate endpoints, and invalid or ambiguous lines refuse", () => {
  const ctx: IGoalContext = context();
  for (const [share, z] of [[0, -1], [0.25, -1.5], [1, -3]] as const) {
    const result = resolveAgainst(ctx, { ...target, share }, { filmSecond: 0 }, owner, [locator]);
    assert.ok(result.success && vclose(result.value.position, { ...zero, z }, precision));
  }
  for (const share of [-1, 2, NaN])
    assert.ok(!prepareAgainst(ctx, { ...target, share }, owner.id, [locator]).success);
  // Several blows of one occurrence share its row. Another occurrence has a row of its own.
  assert.ok(prepareAgainst(ctx, target, owner.id, [locator, { ...locator }]).success);
  for (const list of [[], [locator, { ...locator, row: { ...row } }], [{ row }],
    [{ row, tool: { ...locator.tool!, tip: "guard" } }], [{ row, tool: { ...locator.tool!, from: "absent" } }]])
    assert.ok(!prepareAgainst(ctx, target, owner.id, list).success);
  assert.ok(!prepareAgainst(ctx, target, "a", [locator]).success);
  assert.ok(!prepareAgainst({ ...ctx, custody: [{ ...hold, carrier: "b" }] }, target, owner.id, [locator]).success);
});

test("a struck site follows the requesting body and cannot name a bystander or an unsettled limb", () => {
  const ctx: IGoalContext = context();
  const region: Extract<Target, { type: "against" }> = { ...target, part: "struck" };
  const struck: Target = { type: "site", entity: "b", site: "sternum" };
  const result = resolveAgainst(ctx, region, { filmSecond: 1 }, owner, [{ row, struck, contact: 1 }]);
  assert.ok(result.success && vclose(result.value.position, { x: 0.25, y: 0, z: 1 }, precision));
  assert.ok(!prepareAgainst(ctx, region, owner.id, [{ row, struck: { ...struck, entity: "c" } }]).success);
  const driven = new Map([["b", new Map([["chest", [row.interval]]])]]);
  assert.ok(!resolveAgainst({ ...ctx, driven }, region, { filmSecond: 1 }, owner, [{ row, struck }]).success);
});
