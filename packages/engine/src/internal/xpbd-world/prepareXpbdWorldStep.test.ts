import type { IAutoMoviePhysicalShape, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../test/src/support/unit";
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
  readonly step: (predicted?: () => void) => void;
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
});
