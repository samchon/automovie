import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { type IRig, rigSite } from "../performance/retainedRigs";
import { prepareBearingCompress } from "./prepareBearingCompress";

const identity = Q.identity();

function fixture() {
  const skeleton: IAutoMovieSkeleton = {
    id: "human",
    bones: [
      { bone: "hips", parent: null, rest: { translation: { x: 0, y: 0.9, z: 0 }, rotation: identity, scale: { x: 1, y: 1, z: 1 } }, constraint: null },
      { bone: "spine", parent: "hips", rest: { translation: { x: 0, y: 0.15, z: 0 }, rotation: identity, scale: { x: 1, y: 1, z: 1 } }, constraint: null },
      { bone: "chest", parent: "spine", rest: { translation: { x: 0, y: 0.2, z: 0 }, rotation: identity, scale: { x: 1, y: 1, z: 1 } }, constraint: null },
    ],
  };
  const resolveRaw = K.prepareResolvePose(skeleton);
  const resolve = (pose: Parameters<typeof resolveRaw>[0]) => K.indexResolvedBones(resolveRaw(pose));
  const rig: IRig = {
    human: true,
    skeleton,
    resolve,
    parents: new Map([["hips", null], ["spine", "hips"], ["chest", "spine"]]),
    sites: new Map([["sternum", {
      bone: "chest",
      frame: { position: { x: 0, y: 0.05, z: 0.12 }, rotation: identity },
    }]]),
    measures: new Map([["chestDepth", 0.24]]),
  };
  const root: Frame = { position: { x: 0, y: 0.12, z: 0 }, rotation: Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90) };
  const pose = { skeleton: "human", root: null, joints: [] };
  const bones = resolve(pose);
  const localSternum = rigSite(rig, bones, "sternum")!;
  const worldSternum = Rigid.prepareCompose(root)(localSternum);
  const actor: Reader.ISubject = {
    id: "patient",
    root,
    placement: null,
    frames: [],
    motion: { expression: null, pose },
    clinical: null,
    bones,
    polygon: null,
    velocity: null,
    angularVelocity: null,
    surfaces: [],
    bindings: [],
    travel: [],
    limbs: [],
    layers: [],
    coverage: null,
  };
  const part: Extract<IHumanAction.Part, { type: "bearingCompress" }> = {
    type: "bearingCompress",
    props: {
      site: { type: "site", site: "sternum" },
      by: { type: "root", entity: "press" },
      depth: 0.025,
      start: "compressionWindow",
      end: "end",
    },
  };
  const action: IHumanAction = {
    row: {
      performer: "patient",
      action: "cprChestResponse",
      program: "cprChestResponse",
      occurrence: { root: "cprChestResponse", path: [], iterations: [] },
      role: null,
      overlay: null,
      entry: 2,
      interval: { start: 2, end: 3.25 },
      entryBase: "lying",
      exitBase: "lying",
      defaults: [],
      variations: [],
      requested: undefined,
      decisive: null,
      instants: [
        { name: "compressionWindow", filmSecond: 2 },
        { name: "end", filmSecond: 3.25 },
      ],
      events: [],
    },
    parts: [part],
  };
  const context = {
    actors: new Set(["patient", "press"]),
    rigs: new Map([["patient", rig]]),
    custody: [],
    terminal: 3.25,
    handlebars: new Map(),
    declarations: new Map(),
    driven: new Map(),
    base: () => actor,
    props: {
      declarations: [],
      sites: new Map(),
      carrier: (id: string, _site: string | undefined, instant: Reader.IInstant): Frame | undefined => {
        if (id !== "press") return undefined;
        const dt = instant.filmSecond - 2;
        return {
          position: { ...worldSternum.position, y: worldSternum.position.y - 0.025 * dt },
          rotation: identity,
        };
      },
    },
  } as unknown as IGoalContext;
  return { rig, root, bones, actor, part, action, context, worldSternum };
}

test("tracks live pressing contact along the chest anteroposterior axis and clamps at depth", () => {
  const { rig, root, actor, part, action, context, worldSternum } = fixture();
  const consumed = new Set<IHumanAction.Part>();
  const bound = prepareBearingCompress([action], context, new Map(), consumed);
  assert.deepEqual(bound.refusals, []);
  assert.equal(consumed.has(part), true);
  const apply = bound.value.get("patient")!;
  const world = Rigid.prepareCompose(root);
  for (const second of [2, 2.5, 3, 3.25]) {
    const sample = apply({ filmSecond: second }, actor);
    assert.equal(sample.success, true);
    const comp = sample.value.motion?.pose.compression ?? 0;
    const expected = Math.min(0.025, Math.max(0, 0.025 * (second - 2)));
    assert.ok(Math.abs(comp - expected) < 1e-12, `second=${second} comp=${comp} expected=${expected}`);
    const displaced = world(rigSite(rig, sample.value.bones!, "sternum", comp)!);
    assert.ok(Math.abs(displaced.position.y - (worldSternum.position.y - expected)) < 1e-12);
  }
  assert.equal(Index.chest, 2);
});

test("a nonpositive depth and a depth beyond the yield of the chest are both refused beside a sound press", () => {
  const { action, part, context } = fixture();
  const press = (name: string, depth: number): IHumanAction => ({
    row: { ...action.row, action: name }, parts: [{ ...part, props: { ...part.props, depth } }] });
  const consumed = new Set<IHumanAction.Part>();
  const sound = press("sound", 0.025);
  const bound = prepareBearingCompress([press("shallow", 0), sound, press("deep", 0.1)], context, new Map(), consumed);
  assert.deepEqual(bound.refusals.map(({ action: name, errors }) => [name, errors[0]?.kind, errors[0]?.segments]),
    [["shallow", "parameter", ["depth"]], ["deep", "reach", ["depth"]]]);
  assert.deepEqual([...consumed], sound.parts);
  assert.ok(bound.value.has("patient"));
});
