import type { IAutoMoviePhysicalJoint, IAutoMoviePhysicalShape, IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import { assert, describe, it } from "../../../../../test/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";

const ORIGIN = { x: 0, y: 0, z: 0 };
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

/** A cube of the given half-extent, optionally offset along y in its body frame. */
function box(half: number, y: number = 0): IAutoMoviePhysicalShape {
  return { id: "box", material: "solid", kind: "box", halfExtents: { x: half, y: half, z: half }, transform: { position: { x: 0, y, z: 0 }, rotation: IDENTITY } };
}

/** A sphere at its body's centre. */
function sphere(radius: number): IAutoMoviePhysicalShape {
  return { id: "sphere", material: "solid", kind: "sphere", radius, transform: { position: ORIGIN, rotation: IDENTITY } };
}

/** The plain double loop's overlapping, responding pairs in creation order, by handle. */
function loop(colliders: readonly AutoMovieEngineXpbdCollider[]): string[] {
  const bounds: IAutoMoviePhysicalShapeBounds.IResult[] = colliders.map((collider) => collider.bounds());
  const out: string[] = [];
  for (let i: number = 0; i < colliders.length; i++)
    for (let j: number = i + 1; j < colliders.length; j++) {
      const [a, b, p, q] = [colliders[i]!, colliders[j]!, bounds[i]!, bounds[j]!];
      if (
        a.body === b.body ||
        (!a.body.dynamic && !b.body.dynamic) ||
        p.min.x > q.max.x ||
        q.min.x > p.max.x ||
        p.min.y > q.max.y ||
        q.min.y > p.max.y ||
        p.min.z > q.max.z ||
        q.min.z > p.max.z
      )
        continue;
      out.push(`${a.handle}:${b.handle}`);
    }
  return out;
}

describe("XPBD world broadphase", () => {
  it("offers the filter the double loop's pairs in creation order and numbers the touching pairs from zero", () => {
    const world = new AutoMovieEngineXpbdWorld(ORIGIN);
    for (let k: number = 0; k < 34; k++) {
      // Creation order runs against x and every third body repeats a minimum x,
      // so the sweep's order differs from creation order and has ties.
      const x: number = 0.15 * Math.floor((33 - k) / 3) + 0.05 * (k % 2);
      const body: AutoMovieEngineXpbdBody = world.createBody(k % 11 !== 5, { position: { x, y: 0.03 * (k % 4), z: 0.02 * (k % 3) }, rotation: IDENTITY });
      body.setMass(1, ORIGIN, { x: 0.01, y: 0.01, z: 0.01 }, IDENTITY);
      world.createCollider(body, box(k % 2 ? 0.12 : 0.1), 0.5, 0, false);
      if (k % 13 === 0) world.createCollider(body, box(0.08, 0.1), 0.5, 0, false);
    }
    const expected: string[] = loop(world.colliders);
    const calls: string[] = [];
    world.allowedError = 0.001;
    world.prepareStep((a, b) => (calls.push(`${a.handle}:${b.handle}`), true))();
    const contacts = world.lastContacts();
    const order: string[] = [...new Set(contacts.map((contact) => `${contact.a.handle}:${contact.b.handle}`))];
    assert.ok(expected.length > 40 && order.length > 20, `${expected.length} overlapping, ${order.length} touching`);
    assert.deepEqual(calls, expected);
    const ranks: number[] = order.map((key) => expected.indexOf(key));
    assert.ok(ranks.every((rank, index) => rank !== -1 && (index === 0 || ranks[index - 1]! < rank)));
    assert.deepEqual([...new Set(contacts.map((contact) => contact.pair))], Array.from({ length: order.length }, (_, index) => index));
  });

  it("offers a predicted wake's touching pairs in collider order and clears them once the active body stands apart", () => {
    // Every body but the waking one starts inactive; each exact touch is one diameter along y.
    const world = new AutoMovieEngineXpbdWorld(ORIGIN);
    const ball: IAutoMoviePhysicalShape = sphere(0.25);
    const place = (y: number): AutoMovieEngineXpbdCollider => {
      const body = world.createBody(false, { position: { x: 0, y, z: 0 }, rotation: IDENTITY });
      body.setMass(1, ORIGIN, { x: 1, y: 1, z: 1 }, IDENTITY);
      return world.createCollider(body, ball, 0, 0, true);
    };
    const first = place(0.5);
    const separated = Array.from({ length: 38 }, (_, index) => place(index + 2));
    const waking = place(0);
    // A second sensor sharing the waking body's centre.
    const second = world.createCollider(waking.body, ball, 0, 0, true);
    const last = place(-0.5);
    const offered: [number, number][] = [];
    const step = world.prepareStep((a, b) => (offered.push([a.handle, b.handle]), a !== first));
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
      world.lastContacts().map(({ a, b, pair, detected }) => ({ a: a.handle, b: b.handle, pair, detected })),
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
    assert.deepEqual([offered, world.lastContacts()], [[], []]);
  });

  it("never pairs joined bodies, in a created world or in one restored from its snapshot", () => {
    const world = new AutoMovieEngineXpbdWorld(ORIGIN);
    world.timestep = 1 / 1920;
    // A triangle 0.15 m on a side: every pair of 0.1 m balls overlaps, no centre inside another ball.
    const bodies: AutoMovieEngineXpbdBody[] = [
      [0, 1],
      [0.15, 1],
      [0.075, 1.13],
    ].map(([x, y]) => {
      const body = world.createBody(true, { position: { x: x!, y: y!, z: 0 }, rotation: IDENTITY });
      body.setMass(1, ORIGIN, { x: 0.004, y: 0.004, z: 0.004 }, IDENTITY);
      world.createCollider(body, sphere(0.1), 0.5, 0, false);
      return body;
    });
    const hinge: IAutoMoviePhysicalJoint = {
      id: "hinge",
      parent: "first",
      child: "second",
      parentFrame: { position: { x: 0.15, y: 0, z: 0 }, rotation: IDENTITY },
      childFrame: { position: ORIGIN, rotation: IDENTITY },
      axes: [{ axis: "z", minimum: -Math.PI, maximum: Math.PI, stiffness: 0, damping: 0, maximumTorque: 0, channel: "hinge" }],
    };
    world.createJoint(hinge, bodies[0]!, bodies[1]!);
    const restored = AutoMovieEngineXpbdWorld.restoreSnapshot(world.takeSnapshot());
    world.prepareStep()();
    restored.prepareStep()();
    const pairs = (from: AutoMovieEngineXpbdWorld): string[] => [
      ...new Set(from.lastContacts().map((contact) => `${from.bodies.indexOf(contact.a.body)}:${from.bodies.indexOf(contact.b.body)}`)),
    ];
    assert.deepEqual([pairs(world), pairs(restored)], [["0:2", "1:2"], ["0:2", "1:2"]]);
    assert.deepEqual(restored.takeSnapshot(), world.takeSnapshot());
  });
});

describe("XPBD world broadphase over a frame", () => {
  /** A settling heap of 34 boxes and balls under gravity, every eleventh inactive. */
  function heap(): AutoMovieEngineXpbdWorld {
    const world = new AutoMovieEngineXpbdWorld({ x: 0, y: -9.81, z: 0 });
    world.timestep = 1 / 960;
    for (let k: number = 0; k < 34; k++) {
      const body = world.createBody(k % 11 !== 5, { position: { x: 0.11 * (k % 6), y: 0.12 * Math.floor(k / 6), z: 0.03 * (k % 3) }, rotation: IDENTITY });
      body.setMass(1, ORIGIN, { x: 0.01, y: 0.01, z: 0.01 }, IDENTITY);
      body.setLinvel({ x: ((k * 7) % 5) / 10 - 0.2, y: 0, z: ((k * 3) % 4) / 10 - 0.15 });
      world.createCollider(body, k % 2 ? box(0.05) : sphere(0.05), 0.5, 0, false);
    }
    return world;
  }

  it("steps bit for bit like a sweep per substep, filter calls and pair order included", () => {
    const [swept, framed] = [heap(), heap()];
    const calls: [string[], string[]] = [[], []];
    const steps = [swept.prepareStep((a, b) => (calls[0].push(`${a.handle}:${b.handle}`), true)), framed.prepareStep((a, b) => (calls[1].push(`${a.handle}:${b.handle}`), true), 16)];
    let touching: number = 0;
    for (let substep: number = 0; substep < 96; ++substep) {
      steps[0]!();
      steps[1]!();
      assert.deepEqual(calls[1], calls[0], `substep ${substep}`);
      const pairs = (world: AutoMovieEngineXpbdWorld) => world.lastContacts().map(({ a, b, pair }) => `${pair}:${a.handle}:${b.handle}`);
      assert.deepEqual(pairs(framed), pairs(swept));
      touching += swept.lastContacts().length;
    }
    assert.ok(touching > 0);
    assert.deepEqual(framed.takeSnapshot(), swept.takeSnapshot());
  });
});
