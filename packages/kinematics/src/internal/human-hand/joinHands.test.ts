import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand as Hand,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IRig } from "../performance/retainedRigs";
import { joiningRig } from "../test/finger-joining/joiningFigure";
import { prepareHandContacts } from "./prepareHandContacts";

const rigs: ReadonlyMap<string, IRig> = new Map([["a", joiningRig("left")], ["b", joiningRig("right")]]);
/** Palm on palm with the thumbs on one side. */
const roots: Readonly<Record<string, Frame>> = {
  a: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  b: { position: { x: 0, y: -0.024, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } },
};

function subject(id: string): Reader.ISubject {
  const { skeleton, resolve } = rigs.get(id)!;
  const pose = { skeleton: skeleton!.id, root: null, joints: [] };
  return { id, root: roots[id]!, bones: resolve!(pose), motion: { pose, expression: null }, placement: null, frames: [],
    clinical: null, polygon: null, velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null,
    surfaces: [], bindings: [] };
}

function clasp(performer: "a" | "b", fingers: Hand.Joining): IHumanAction {
  const side: AutoMovieHumanSide = performer === "a" ? "left" : "right";
  return { row: {
    performer, action: "clasp", program: "gesture", occurrence: { root: "clasp", path: [], iterations: [] },
    role: null, overlay: null, entry: 0, interval: { start: 0, end: 3 }, entryBase: "standing", exitBase: "standing",
    defaults: [], variations: [], requested: undefined, decisive: null, events: [],
    instants: ["start", "touch", "release", "end"].map((name, filmSecond) => ({ name, filmSecond })),
  }, parts: [{ type: "handClose", props: {
    side, start: "touch", end: "release", grip: "hook", fingers,
    target: performer === "a" ? { type: "site", entity: "b", site: "palmRight" } : { type: "site", entity: "a", site: "palmLeft" },
  } }] };
}

function prepare(...humans: IHumanAction[]) {
  return prepareHandContacts({ timing: {
    interval: { start: 0, end: 3 }, humans, performers: ["a", "b"], actions: humans.map(({ row }) => row),
    tracks: [], calls: [], cues: [], events: [], interactions: [],
  } }, {
    actors: new Set(["a", "b"]), rigs: new Map(rigs), terminal: 3, base: subject,
    declarations: new Map(), driven: new Map(), props: { declarations: [], sites: new Map() },
  });
}

test("two hands lace their fingers, the named one outermost, and both hold", () => {
  for (const leader of ["a", "b"] as const) {
    const joining = { type: "interlaced", first: { performer: leader, side: leader === "a" ? "left" : "right" } } as const;
    const result = prepare(clasp("a", joining), clasp("b", joining));
    assert.ok(result.success && result.value.apply);
    assert.deepEqual(result.value.contacts.map(({ performer, kind, start, end }) => ({ performer, kind, start, end })),
      ["a", "b"].map((performer) => ({ performer, kind: "grip", start: 1, end: 2 })));
    for (const id of ["a", "b"] as const) {
      const shown = result.value.apply({ filmSecond: 1.5 }, subject(id));
      assert.ok(shown.success);
      const place = Rigid.preparePoint(roots[id]!);
      const at = (joint: "IndexProximal" | "IndexIntermediate"): number =>
        place(shown.value.bones![Index[`${id === "a" ? "left" : "right"}${joint}`]]!.worldPosition).z;
      // The thumbs are towards +Z. The knuckles of both index fingers are level there.
      assert.equal(Math.sign(at("IndexIntermediate") - at("IndexProximal")), id === leader ? 1 : -1);
    }
  }
});

test("hands that state different joinings, or a leader who is neither of them, are refused", () => {
  const first = { performer: "a", side: "left" } as const;
  const mixed = prepare(clasp("a", { type: "interlaced", first }), clasp("b", { type: "hooked" }));
  assert.ok(!mixed.success && mixed.errors[0]?.kind === "conflict");
  assert.deepEqual(mixed.errors[0].segments, ["clasp", "fingers"]);
  const stranger = { type: "interlaced", first: { performer: "c", side: "left" } } as const;
  const lost = prepare(clasp("a", stranger), clasp("b", stranger));
  assert.ok(!lost.success && lost.errors[0]?.kind === "reference");
  assert.deepEqual(lost.errors[0].segments, ["clasp", "fingers", "first"]);
});
