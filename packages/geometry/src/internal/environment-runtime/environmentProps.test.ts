import type {
  IAutoMovieModelPlace, IAutoMoviePropRelation, IAutoMoviePropSpec, IAutoMovieQuaternion, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IEnvironmentState } from "./IEnvironmentState";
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

test("an object prop without an explicit footprint derives its box and mass from its model parts and body", () => {
  const hostTop = site("top", { x: 0, y: 1, z: 0 }, {
    extent: [{ x: -1, y: 0, z: -1 }, { x: 1, y: 0, z: -1 }, { x: 1, y: 0, z: 1 }, { x: -1, y: 0, z: 1 }],
    load: 100,
  });
  const state = {
    props: [
      {
        node: "host",
        model: {
          parts: [{
            id: "table",
            name: "table",
            attachedBone: null,
            material: "wood",
            transform: { translation: { x: 0, y: 0.5, z: 0 }, rotation: upright, scale: { x: 1, y: 1, z: 1 } },
            geometry: { type: "primitive", shape: { type: "box", width: 2, height: 1, depth: 2 } },
          }],
          affordances: [hostTop],
          body: { mass: 20, centerOfMass: { x: 0, y: 0.5, z: 0 } },
        },
        placement: { relations: [], clearance: [] },
      },
      {
        node: "guest",
        model: {
          parts: [{
            id: "crate",
            name: "crate",
            attachedBone: null,
            material: "wood",
            transform: { translation: { x: 0, y: 0.25, z: 0 }, rotation: upright, scale: { x: 1, y: 1, z: 1 } },
            geometry: { type: "primitive", shape: { type: "box", width: 0.5, height: 0.5, depth: 0.5 } },
          }],
          affordances: [],
          body: { mass: 5, centerOfMass: { x: 0, y: 0.25, z: 0 } },
        },
        placement: {
          relations: [{ kind: "on-support", target: { kind: "prop-affordance", prop: "host", affordance: "top" } }],
          clearance: [],
        },
      },
    ],
    layout: {
      placements: [
        { id: "host", path: ["host"], frame: { position: { x: 0, y: 0, z: 0 }, rotation: upright } },
        { id: "guest", path: ["guest"], frame: { position: { x: 0, y: 1, z: 0 }, rotation: upright } },
      ],
    },
    layers: [],
    patches: [],
  } as unknown as IEnvironmentState;
  const told: string[] = [];
  environmentProps(state, (fault) => { told.push(fault.message); });
  assert.deepEqual(told, []);
});
