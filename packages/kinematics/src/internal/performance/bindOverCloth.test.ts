import type { IAutoMoviePerformanceReader as Reader, IAutoMovieRigidTransform as Frame } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IBodySolution } from "../body-solve/IBodySolution";
import type { IHumanAction } from "../human-action/IHumanAction";
import { bindOverCloth } from "./bindOverCloth";
import type { IKinematicBinding } from "./IKinematicBinding";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import { joinedPerformers } from "./joinedPerformers";
import { preparePerformanceReader } from "./preparePerformanceReader";

const frame: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const interval = { start: 0, end: 1 };

function act(performer: string, entity: string, site: string): IHumanAction {
  return { row: {
    performer, action: "reach", program: "reach", role: null, overlay: null,
    occurrence: { root: "reach", path: [], iterations: [] }, entry: 0, entryBase: "standing", exitBase: "standing",
    defaults: [], variations: [], interval, decisive: null, requested: undefined, events: [],
    instants: [{ name: "start", filmSecond: 0 }, { name: "end", filmSecond: 1 }],
  }, parts: [{ type: "reachArm", props: { side: "right", stages: [{ type: "goal", start: "end",
    goal: { effector: { type: "hand", side: "right" }, target: { type: "site", entity, site } } }] } }] };
}

function stage(humans: readonly IHumanAction[]): IPerformanceSnapshot {
  return {
    selection: { target: "performance", id: "cloth" }, environment: undefined,
    performers: [], simulations: [], groupContacts: [], forces: [],
    props: [{ id: "cup", points: {}, frame }, { id: "coat", points: {}, frame, soft: { type: "clothFollow", wearer: "b", cloth: {
      type: "layer", dressing: { type: "reference", target: "dressing", id: "look" }, layer: "coat",
    } } }] as unknown as IPerformanceSnapshot["props"],
    timing: { interval, actions: [], performers: ["a", "b", "c", "d"], calls: [], events: [], cues: [],
      interactions: [], tracks: [], humans },
  };
}

function show(carrier?: () => Frame | undefined): Reader {
  return preparePerformanceReader({ actions: [], cues: [], interactions: [], contacts: [], events: [], simulations: [], custody: [] },
    interval, () => assert.fail(), undefined, { declarations: [], sites: new Map(), carrier });
}

/** Bind the bodies one by one and remember what each binding searched for. */
function run(humans: readonly IHumanAction[], place: Frame | undefined) {
  const bound: { readonly humans: number; readonly searched: string[]; readonly pocket: unknown; readonly cup: unknown }[] = [];
  let drapes = 0;
  const result = bindOverCloth({
    snapshot: stage(humans), sites: new Map([["coat", new Map([["pocket", frame]])]]),
    bind({ timing }, { cloth, solve }) {
      const searched: string[] = [];
      for (const id of timing.performers) {
        const search = (): IBodySolution | null => {
          searched.push(id);
          return null;
        };
        const request: IKinematicBinding.ISolve = { stage: "reference", performers: [id] };
        if (solve) solve(request, search);
        else search();
      }
      bound.push({ humans: timing.humans!.length, searched,
        pocket: cloth?.("coat", "pocket", { filmSecond: 1 }), cup: cloth?.("cup", "handle", { filmSecond: 1 }) });
      return { success: true, value: show() };
    },
    drape() {
      ++drapes;
      return { success: true, value: show(() => place) };
    },
  });
  assert.ok(result.bodies.success && result.draped?.success);
  return { bound, drapes };
}

test("a performance without a goal on a cloth is bound and draped once", () => {
  const { bound, drapes } = run([act("a", "cup", "handle")], undefined);
  assert.equal(drapes, 1);
  assert.deepEqual(bound, [{ humans: 1, searched: ["a", "b", "c", "d"], pocket: undefined, cup: undefined }]);
});

test("a hand on a pocket is bound over the first cloth, and only the bodies that depend on it are searched again", () => {
  const pocket: Frame = { ...frame, position: { x: 1, y: 2, z: 3 } };
  const { bound, drapes } = run([act("a", "coat", "pocket"), act("c", "a", "chest")], pocket);
  assert.equal(drapes, 2);
  assert.deepEqual(bound, [
    { humans: 1, searched: ["a", "b", "c", "d"], pocket: undefined, cup: undefined },
    { humans: 2, searched: ["a", "c"], pocket, cup: undefined },
  ]);
});

test("a place that the cloth does not show is refused, not read from the rigid model", () => {
  const { bound } = run([act("a", "coat", "pocket")], undefined);
  assert.equal(bound[1]!.pocket, null);
});

test("performers are joined over the props that they share and never over a cloth", () => {
  const joined = joinedPerformers(stage([act("a", "coat", "pocket"), act("a", "cup", "handle"),
    act("c", "cup", "handle"), act("d", "coat", "pocket")]), ["a"]);
  assert.deepEqual(["a", "b", "c", "d"].filter((id) => joined.has(id)), ["a", "c"]);
});
