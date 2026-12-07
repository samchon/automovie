import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { IAutoMoviePhysicalShape, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { buildXpbdArticulationForest } from "../xpbd-articulation/buildXpbdArticulationForest";
import { prepareXpbdJointPositions } from "../xpbd-joint/prepareXpbdJointPositions";
import { prepareXpbdLoopMotors } from "../xpbd-joint/prepareXpbdLoopMotors";
import type { IXpbdJointTopology } from "./IXpbdJointTopology";
import { XpbdWorldRuntime } from "./XpbdWorldRuntime";
import { prepareXpbdWorldStep } from "./prepareXpbdWorldStep";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

/** A cube of the given half-extent at its body's centre. */
function box(half: number): IAutoMoviePhysicalShape {
  return { id: "box", material: "solid", kind: "box", halfExtents: { x: half, y: half, z: half }, transform: { position: ORIGIN, rotation: IDENTITY } };
}

/** A sphere at its body's centre. */
function sphere(radius: number): IAutoMoviePhysicalShape {
  return { id: "sphere", material: "solid", kind: "sphere", radius, transform: { position: ORIGIN, rotation: IDENTITY } };
}

interface IBound {
  readonly step: ReturnType<typeof prepareXpbdWorldStep>;
  readonly contacts: () => readonly AutoMovieEngineXpbdWorld.IContact[];
}

/** Bodies and colliders in creation order, with handles counted across both. */
interface IScene {
  readonly gravity: IAutoMovieVector3;
  readonly timestep: number;
  readonly bodies: AutoMovieEngineXpbdBody[];
  readonly colliders: AutoMovieEngineXpbdCollider[];
  body(dynamic: boolean, position: IAutoMovieVector3): AutoMovieEngineXpbdBody;
  collider(body: AutoMovieEngineXpbdBody, shape: IAutoMoviePhysicalShape, friction: number, sensor: boolean): AutoMovieEngineXpbdCollider;
}

/** Build the scene with the world runtime's own body and collider builders. */
function scene(gravity: IAutoMovieVector3, timestep: number): IScene {
  const bodies: AutoMovieEngineXpbdBody[] = [];
  const colliders: AutoMovieEngineXpbdCollider[] = [];
  const runtime: XpbdWorldRuntime = new XpbdWorldRuntime(
    {
      gravity,
      bodies,
      colliders,
      joints: [],
      timestep,
      allowedError: 0.001,
      contactFrequency: 30,
      adoptJoint: () => {
        throw new Error("The scene has no joints");
      },
    },
    gravity,
  );
  return {
    gravity,
    timestep,
    bodies,
    colliders,
    body: (dynamic, position) => runtime.createBody(dynamic, { position, rotation: IDENTITY }),
    collider: (body, shape, friction, sensor) => runtime.createCollider(body, shape, friction, 0, sensor),
  };
}

/** Bind one step of a scene with no joints, holding its contacts. */
function bind(world: IScene, filter: AutoMovieEngineXpbdWorld.Filter, substeps: number): IBound {
  let found: AutoMovieEngineXpbdWorld.IContact[] = [];
  const forest = buildXpbdArticulationForest([]);
  const topology: IXpbdJointTopology = { forest, positions: prepareXpbdJointPositions(forest), loopMotors: forest.loops.map(prepareXpbdLoopMotors) };
  return {
    step: prepareXpbdWorldStep({
      timestep: world.timestep,
      gravity: world.gravity,
      allowedError: 0.001,
      contactFrequency: 30,
      substeps,
      bodies: world.bodies,
      colliders: world.colliders,
      filter,
      topology: () => topology,
      readContacts: () => found,
      writeContacts: (contacts) => {
        found = contacts;
      },
    }),
    contacts: () => found,
  };
}

/** A settling heap of 34 boxes and balls under gravity, every eleventh inactive. */
function heap(): IScene {
  const world: IScene = scene({ x: 0, y: -9.81, z: 0 }, 1 / 960);
  for (let k: number = 0; k < 34; k++) {
    const body = world.body(k % 11 !== 5, { x: 0.11 * (k % 6), y: 0.12 * Math.floor(k / 6), z: 0.03 * (k % 3) });
    body.setMass(1, ORIGIN, { x: 0.01, y: 0.01, z: 0.01 }, IDENTITY);
    body.setLinvel({ x: ((k * 7) % 5) / 10 - 0.2, y: 0, z: ((k * 3) % 4) / 10 - 0.15 });
    world.collider(body, k % 2 ? box(0.05) : sphere(0.05), 0.5, false);
  }
  return world;
}

describe("prepareXpbdWorldStep", () => {
  it("steps bit for bit like a sweep per substep when one collection covers a frame, filter calls and pair order included", () => {
    const [swept, framed] = [heap(), heap()];
    const calls: [string[], string[]] = [[], []];
    const steps: [IBound, IBound] = [
      bind(swept, (a, b) => (calls[0].push(`${a.handle}:${b.handle}`), true), 1),
      bind(framed, (a, b) => (calls[1].push(`${a.handle}:${b.handle}`), true), 16),
    ];
    const pairs = (bound: IBound): string[] => bound.contacts().map(({ a, b, pair }) => `${pair}:${a.handle}:${b.handle}`);
    let touching: number = 0;
    for (let substep: number = 0; substep < 96; ++substep) {
      steps[0].step();
      steps[1].step();
      assert.deepEqual(calls[1], calls[0], `substep ${substep}`);
      assert.deepEqual(pairs(steps[1]), pairs(steps[0]));
      touching += steps[0].contacts().length;
    }
    assert.ok(touching > 0);
    // Every body's float64 state, signed zeros included, matches.
    const state = (world: IScene) => world.bodies.map(({ center, orientation, velocity, angularVelocity }) => ({ center, orientation, velocity, angularVelocity }));
    assert.deepStrictEqual(state(framed), state(swept));
  });

  it("offers a predicted wake's touching pairs in collider order and clears them once the active body stands apart", () => {
    // Every body but the waking one starts inactive; each exact touch is one diameter along y.
    const world: IScene = scene(ORIGIN, 1 / 60);
    const ball: IAutoMoviePhysicalShape = sphere(0.25);
    const place = (y: number): AutoMovieEngineXpbdCollider => {
      const body = world.body(false, { x: 0, y, z: 0 });
      body.setMass(1, ORIGIN, { x: 1, y: 1, z: 1 }, IDENTITY);
      return world.collider(body, ball, 0, true);
    };
    const first = place(0.5);
    const separated = Array.from({ length: 38 }, (_, index) => place(index + 2));
    const waking = place(0);
    // A second sensor sharing the waking body's centre.
    const second = world.collider(waking.body, ball, 0, true);
    const last = place(-0.5);
    const offered: [number, number][] = [];
    const { step, contacts } = bind(world, (a, b) => (offered.push([a.handle, b.handle]), a !== first), 16);
    step();
    assert.deepEqual(offered, []);
    step(() => {
      waking.body.setDynamic(true);
      waking.body.freezeInverseInertia();
    });
    assert.deepEqual(offered, [
      [first.handle, waking.handle],
      [first.handle, second.handle],
      [waking.handle, last.handle],
      [second.handle, last.handle],
    ]);
    assert.deepEqual(
      contacts().map(({ a, b, pair, detected }) => ({ a: a.handle, b: b.handle, pair, detected })),
      [
        { a: waking.handle, b: last.handle, pair: 0, detected: 0 },
        { a: second.handle, b: last.handle, pair: 1, detected: 0 },
      ],
    );
    // Sensor touches leave the waking pose where it was.
    assert.deepEqual(waking.body.translation(), ORIGIN);
    offered.length = 0;
    step(() => {
      waking.body.setDynamic(false);
      separated[0]!.body.setDynamic(true);
      separated[0]!.body.freezeInverseInertia();
    });
    assert.deepEqual([offered, contacts()], [[], []]);
  });

  it("reads each collider's bounds once a substep for prediction and detection, and again only for a body the prediction wakes", () => {
    // Balls of 0.25 m without gravity: one awake at x = 0, one resting at
    // x = 2, one awake far off at x = 5.
    const world: IScene = scene(ORIGIN, 1 / 60);
    const reads: number[] = [];
    const ball = (dynamic: boolean, x: number): AutoMovieEngineXpbdCollider => {
      const body = world.body(dynamic, { x, y: 0, z: 0 });
      body.setMass(1, ORIGIN, { x: 1, y: 1, z: 1 }, IDENTITY);
      const collider = world.collider(body, sphere(0.25), 0, false);
      const place: number = reads.push(0) - 1;
      const own = collider.bounds.bind(collider);
      collider.bounds = () => (++reads[place]!, own());
      return collider;
    };
    const moving = ball(true, 0);
    const resting = ball(false, 2);
    ball(true, 5);
    const { step, contacts } = bind(world, () => true, 16);

    step();
    assert.deepEqual(reads, [1, 1, 1], "a substep without prediction reader");
    reads.fill(0);
    let table: readonly number[] = [];
    step((boxes) => {
      table = boxes.map(({ max }) => max.x);
      // The settled body wakes at a held pose 0.4 m from the moving ball.
      resting.body.place({ x: 0.4, y: 0, z: 0 }, IDENTITY);
      resting.body.setDynamic(true);
      resting.body.freezeInverseInertia();
    });
    assert.deepEqual(reads, [1, 2, 1], "one read each, and the woken body's again");
    assert.deepEqual(table, [0.25, 2.25, 5.25]);
    // Detection read the woken pose: the balls overlap by 0.1 m.
    const [contact] = contacts();
    assert.equal(contacts().length, 1);
    assert.deepEqual([contact!.a, contact!.b], [moving, resting]);
    assert.ok(Math.abs(contact!.detected + 0.1) < 1e-12);
  });

  it("executes zero narrowphase checks for separated rigid bodies and scales linearly across disjoint clusters (#4777)", () => {
    for (const count of [12, 120]) {
      const world: IScene = scene(ORIGIN, 1 / 960);
      for (let i: number = 0; i < count; ++i) {
        const body = world.body(true, { x: i * 4, y: 0, z: 0 });
        body.setMass(1, ORIGIN, { x: 0.1, y: 0.1, z: 0.1 }, IDENTITY);
        world.collider(body, box(0.25), 0.5, false);
      }
      let filterCalls: number = 0;
      const { step, contacts } = bind(
        world,
        () => {
          ++filterCalls;
          return true;
        },
        16,
      );
      for (let s: number = 0; s < 16; ++s) {
        step();
        assert.equal(contacts().length, 0);
      }
      assert.equal(filterCalls, 0, `separated B=${count} filterCalls`);
    }

    function runDisjointClusters(duos: number): { readonly filterCalls: number; readonly contactTotal: number } {
      const world: IScene = scene(ORIGIN, 1 / 960);
      for (let k: number = 0; k < duos; ++k) {
        const cx: number = k * 6;
        const a = world.body(true, { x: cx, y: 0, z: 0 });
        const b = world.body(true, { x: cx + 0.45, y: 0, z: 0 });
        a.setMass(1, ORIGIN, { x: 0.1, y: 0.1, z: 0.1 }, IDENTITY);
        b.setMass(1, ORIGIN, { x: 0.1, y: 0.1, z: 0.1 }, IDENTITY);
        world.collider(a, box(0.25), 0.5, false);
        world.collider(b, box(0.25), 0.5, false);
      }
      let filterCalls: number = 0;
      let contactTotal: number = 0;
      const { step, contacts } = bind(
        world,
        () => {
          ++filterCalls;
          return true;
        },
        16,
      );
      for (let s: number = 0; s < 8; ++s) {
        step();
        contactTotal += contacts().length;
      }
      return { filterCalls, contactTotal };
    }

    const small = runDisjointClusters(6);
    const large = runDisjointClusters(60);
    assert.ok(small.filterCalls > 0);
    assert.ok(small.contactTotal > 0);
    // Exact 10x linear scaling for 10x clusters (never O(B^2) all-pairs).
    assert.equal(large.filterCalls, 10 * small.filterCalls);
    assert.equal(large.contactTotal, 10 * small.contactTotal);
  });
});
