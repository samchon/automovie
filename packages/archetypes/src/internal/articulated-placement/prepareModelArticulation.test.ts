import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { prepareModelArticulation } from "./prepareModelArticulation";

const ROUNDING: number = 128 * Number.EPSILON;
const CRANK: IAutoMovieAffordance = {
  id: "crank",
  kind: "crank",
  frame: AutoMovieArchetypeFrame.upright({ x: 0, y: 0, z: 0 }),
  extent: null,
  travel: 180,
  parts: ["arm"],
};
/** Driven at a quarter of the crank's degrees. */
const LEVER: IAutoMovieAffordance = {
  id: "lever",
  kind: "hinge",
  frame: CRANK.frame,
  extent: null,
  travel: 30,
  follows: { type: "ratio", id: "crank", ratio: 0.25 },
};
/** A pedal 2 m out and 1 m up on the crank, which the crank carries upright. */
const PEDAL: IAutoMovieAffordance = {
  id: "pedal",
  kind: "pedal",
  frame: AutoMovieArchetypeFrame.upright({ x: 2, y: 1, z: 0 }),
  extent: null,
  travel: 0.5,
  rides: "crank",
};
/** A grip on the arm part, which the crank's part list carries. */
const GRIP: IAutoMovieAffordance = {
  id: "grip",
  kind: "handle",
  frame: AutoMovieArchetypeFrame.upright({ x: 1, y: 0, z: 0 }),
  extent: null,
  materialPart: "arm",
};
const MODEL = prepareModelArticulation("rig", { parts: [], affordances: [CRANK, LEVER, PEDAL, GRIP] });

test("indexes each contact by place and each carried part by the articulation that drives it", (): void => {
  assert.deepEqual([...MODEL.byId], [["crank", 0], ["lever", 1], ["pedal", 2], ["grip", 3]]);
  assert.deepEqual([...MODEL.partOwners], [["arm", { place: 0, drive: 0 }]]);
});

test("derives a follower's travel from its leader's", (): void => {
  const posed = MODEL.project(new Map([["crank", 80]]));
  assert.equal(posed.travels.get("crank"), 80);
  assert.equal(posed.travels.get("lever"), 20);
  // Without input, every leader rests at zero and so does its follower.
  assert.equal(MODEL.project(new Map()).travels.get("lever"), 0);
});

test("carries a pedal around the crank's axis without turning it", (): void => {
  const motion = MODEL.project(new Map([["crank", 90]])).motion(2);
  const frame = AutoMovieArchetypeFrame.move(motion, PEDAL.frame);
  // (2, 1, 0) turned 90 degrees about +Y is (0, 1, -2).
  assert.ok(Math.hypot(frame.translation.x, frame.translation.y - 1, frame.translation.z + 2) <= ROUNDING);
  const { x, y, z, w } = frame.rotation;
  assert.ok(Math.hypot(x, y, z, Math.abs(w) - 1) <= ROUNDING);
});

test("turns a contact on a carried part with the articulation that carries the part", (): void => {
  const frame = AutoMovieArchetypeFrame.move(MODEL.project(new Map([["crank", 90]])).motion(3), GRIP.frame);
  assert.ok(Math.hypot(frame.translation.x, frame.translation.y, frame.translation.z + 1) <= ROUNDING);
});

test("refuses a follower driven outside its own range", (): void => {
  // 160 degrees of crank sets the lever to 40, past its 30.
  assert.throws(() => MODEL.project(new Map([["crank", 160]])), {
    name: "AutoMovieArchetypeRefusal",
    kind: "articulation",
    axis: "lever",
    value: 40,
    feasible: { kind: "range", minimum: 0, maximum: 30, unit: "degrees" },
  });
});

test("refuses a follower whose leader is no articulation of the model", (): void => {
  const model = prepareModelArticulation("rig", {
    parts: [],
    affordances: [GRIP, { ...LEVER, follows: { type: "ratio", id: "grip", ratio: 1 } }],
  });
  assert.throws(() => model.project(new Map()), { kind: "articulation", axis: "lever", value: "grip" });
});
