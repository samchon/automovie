import type {
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironmentEntry,
  IAutoMovieModel,
  IAutoMovieModelPlace,
  IAutoMoviePropRelation,
  IAutoMoviePropSpec,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ENVIRONMENT_MODEL } from "../model-runtime/ENVIRONMENT_MODEL";
import { LENT_PRODUCT } from "../model-runtime/LENT_PRODUCT";
import { digestTestContent } from "../test/model/digestTestContent";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentInput } from "./environmentInput";
import { environmentLayout } from "./environmentLayout";
import { environmentProps } from "./environmentProps";

const upright: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
/** A quarter turn about the vertical. */
const quarter: IAutoMovieQuaternion = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

function site(id: string, at: IAutoMovieVector3,
  rest: Partial<IAutoMovieModelPlace> = {}): IAutoMovieModelPlace {
  return {
    id, extent: null, frame: { translation: at, rotation: upright, scale: { x: 1, y: 1, z: 1 } }, ...rest,
  } as IAutoMovieModelPlace;
}

/** A host of 2 x 1 x 2 m at the origin and a guest box of 0.2 m staged above it. */
function faults(host: IAutoMovieModelPlace, relation: Pick<IAutoMoviePropRelation, "kind" | "site" | "free">,
  position: IAutoMovieVector3, rotation: IAutoMovieQuaternion = upright): string[] {
  const prop = (node: string, affordances: IAutoMovieModelPlace[], half: IAutoMovieVector3,
    relations: IAutoMoviePropRelation[]): IAutoMoviePropSpec => ({
    node, model: { parts: [], affordances },
    placement: { relations, clearance: [], footprint: { min: { x: -half.x, y: 0, z: -half.z }, max: { x: half.x, y: half.y, z: half.z } } },
  }) as unknown as IAutoMoviePropSpec;
  const state = {
    props: [
      prop("host", [host], { x: 1, y: 1, z: 1 }, []),
      prop("guest", [site("back", { x: 0, y: 0.1, z: 0 })], { x: 0.1, y: 0.2, z: 0.1 },
        [{ ...relation, target: { kind: "prop-affordance", prop: "host", affordance: host.id } }]),
    ],
    layout: { placements: [
      { id: "host", path: ["host"], frame: { position: { x: 0, y: 0, z: 0 }, rotation: upright } },
      { id: "guest", path: ["guest"], frame: { position, rotation } },
    ] },
    layers: [], patches: [],
  } as unknown as IEnvironmentState;
  const told: string[] = [];
  environmentProps(state, (fault) => { told.push(fault.message); });
  return told;
}

test("a thing rests on any face, line or point of another", () => {
  const rest = { kind: "on-support" } as const;
  const at = (x: number, y: number, z: number = 0): IAutoMovieVector3 => ({ x, y, z });
  for (const [host, height, off] of [
    [site("top", at(0, 1), { extent: [at(-1, 0, -1), at(1, 0, -1), at(0, 0, 1)] }), 1, 3],
    [site("saddle", at(0, 1), { width: 1, depth: 0.5 }), 1, 3],
    [site("rail", at(0, 1), { length: 1, radius: 0.02 }), 1.02, 3],
    [site("nail", at(0, 1)), 1, 3],
  ] as const) {
    assert.deepEqual(faults(host, rest, at(0, height)), [], host.id);
    assert.match(faults(host, rest, at(0, height + 0.5))[0]!, /^Support gap is 0\.5/, host.id);
    assert.deepEqual(faults(host, rest, at(off, height)), ["No overlap with support"], host.id);
  }
});

test("a thing's site meets the contact it is attached to, but for the free motion", () => {
  const post: IAutoMovieModelPlace = site("post", { x: 0, y: 1, z: 0 });
  const seated: IAutoMovieVector3 = { x: 0, y: 0.9, z: 0 };
  assert.deepEqual(faults(post, { kind: "attached", site: "back" }, seated), []);
  assert.match(faults(post, { kind: "attached", site: "back" }, { x: 0, y: 1.1, z: 0 })[0]!, /lies 0\.2/);
  assert.match(faults(post, { kind: "attached", site: "back" }, seated, quarter)[0]!, /turned/);
  assert.deepEqual(faults(post, { kind: "attached", site: "back", free: { axis: "y", turn: true } }, seated, quarter), []);
  const sliding = { axis: "y", slide: { least: 0, most: 0.3 } } as const;
  assert.deepEqual(faults(post, { kind: "attached", site: "back", free: sliding }, { x: 0, y: 1.1, z: 0 }), []);
  assert.match(faults(post, { kind: "attached", site: "back", free: sliding }, { x: 0, y: 1.3, z: 0 })[0]!, /lies 0\.1/);
  // A hanging thing meets the point alone; its turn is taken as staged.
  assert.deepEqual(faults(post, { kind: "suspended", site: "back" }, seated, quarter), []);
  assert.deepEqual(faults(post, { kind: "attached", site: "front" }, seated), ["Name an affordance of the prop itself"]);
  assert.equal(faults(post, { kind: "on-support", site: "back" }, { x: 0, y: 1, z: 0 }).length, 1);
  assert.deepEqual(faults(post, { kind: "attached" }, { x: 0, y: 5, z: 0 }), [], "a citation alone");
});

test("environmentInput preserves object prop parts and body for environmentObject depth and environmentProps load/gap checks", () => {
  const hostTop = site("top", { x: 0, y: 1, z: 0 }, {
    extent: [{ x: -1, y: 0, z: -1 }, { x: 1, y: 0, z: -1 }, { x: 1, y: 0, z: 1 }, { x: -1, y: 0, z: 1 }],
    load: 1,
  });
  const scenes: Record<string, IAutoMovieModel> = {
    table: {
      id: "table",
      name: "table",
      origin: "generated",
      parts: [{
        id: "slab",
        name: "slab",
        attachedBone: null,
        material: "wood",
        transform: { translation: { x: 0, y: 0.5, z: 0 }, rotation: upright, scale: { x: 1, y: 1, z: 1 } },
        geometry: { type: "primitive", shape: { type: "box", width: 2, height: 1, depth: 2 } },
      }],
      materials: [],
      affordances: [hostTop],
      body: { mass: 20, centerOfMass: { x: 0, y: 0.5, z: 0 } },
      asset: null,
    },
    crate: {
      id: "crate",
      name: "crate",
      origin: "generated",
      parts: [{
        id: "block",
        name: "block",
        attachedBone: null,
        material: "wood",
        transform: { translation: { x: 0, y: 0, z: 0 }, rotation: upright, scale: { x: 1, y: 1, z: 1 } },
        geometry: { type: "primitive", shape: { type: "box", width: 0.5, height: 0.5, depth: 0.5 } },
      }],
      materials: [],
      affordances: [],
      body: { mass: 50, centerOfMass: { x: 0, y: 0, z: 0 } },
      asset: null,
    },
  };

  function runEnvironment(crateY: number) {
    const entries: readonly IAutoMovieEnvironmentEntry[] = [
      {
        type: "place",
        id: "host",
        place: { offset: { x: 0, y: 0, z: 0 } },
        content: {
          type: "object",
          model: { type: "reference", target: "model", id: "table" },
          grounds: ["top"],
          prop: { placement: { relations: [], clearance: [], footprint: null } },
        },
      },
      {
        type: "place",
        id: "guest",
        place: { offset: { x: 0, y: crateY, z: 0 } },
        content: {
          type: "object",
          model: { type: "reference", target: "model", id: "crate" },
          prop: {
            placement: {
              relations: [{ kind: "on-support", target: { kind: "prop-affordance", prop: "room/host", affordance: "top" } }],
              clearance: [],
              footprint: null,
            },
          },
        },
      },
    ];
    const request = {
      run: (_site: unknown, fn: (context: unknown) => unknown) => fn({
        member: (target: string, id: string) => {
          if (target === "environment" && id === "room") {
            return {
              id: "room",
              field: (name: string) => (name === "entries" ? { value: entries } : undefined),
            };
          }
          if (target === "model" && Object.hasOwn(scenes, id)) return { id };
          return undefined;
        },
      }),
      model: {
        [ENVIRONMENT_MODEL]: (source: { id: string }) => ({
          success: true,
          value: { key: `k-${source.id}`, model: { id: source.id, name: source.id } },
        }),
        [LENT_PRODUCT]: (pub: { model: { id: string } }, demand: { type: string }) => {
          const s = scenes[pub.model.id]!;
          if (demand.type === "scene") return { success: true, value: s };
          if (demand.type === "fixedParts") return { success: true, value: s.parts.map((p) => p.id) };
          if (demand.type === "joints") return { success: true, value: [] };
          if (demand.type === "statedRig") return { success: true, value: null };
          if (demand.type === "solids") return { success: true, value: {} };
          throw new Error(`Unexpected product ${demand.type}`);
        },
      },
    } as unknown as IAutoMovieCompilerRequest;

    const input = environmentInput(request, { target: "environment", id: "room" });
    assert.ok(input.success && input.value !== null);
    const faults: string[] = [];
    const state = environmentLayout(input.value, digestTestContent, (fault) => {
      faults.push(fault.message);
    });
    return { state, faults };
  }

  // Centered crate (local y in [-0.25, 0.25]) seated at y = 1.25 rests flush on host top (y = 1):
  // must preserve host ground depth=0 (fails if parts: []), report no support gap fault
  // (fails with 0.25 m gap if parts: []), and report the overweight load fault (fails if body: null).
  const seated = runEnvironment(1.25);
  assert.equal(seated.state.grounds[0]?.depth, 0);
  assert.equal(
    seated.faults.some((m) => /^Support gap/.test(m)),
    false,
    `expected no support gap when seated at y=1.25, got ${JSON.stringify(seated.faults)}`,
  );
  assert.ok(
    seated.faults.some((m) => /weighs .* N, and it bears 1 N/.test(m)),
    `expected load fault for 50 kg crate on 1 N site, got ${JSON.stringify(seated.faults)}`,
  );

  // Centered crate placed at y = 1.75 (bottom at y = 1.5, 0.5 m above host top at y = 1) must
  // derive its box from model.parts and report a 0.5 m gap (fails with 0.75 m gap if parts: []).
  const floating = runEnvironment(1.75);
  assert.ok(
    floating.faults.some((m) => /^Support gap is 0\.5/.test(m)),
    `expected 0.5 m support gap fault, got ${JSON.stringify(floating.faults)}`,
  );
});
