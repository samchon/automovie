import type {
  IAutoMoviePhysicalControllerCheckpoint,
  IAutoMoviePhysicalSegmentState,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PhysicalFixtures } from "../../../../../tooling/test-runner/src/support/engine/PhysicalFixtures";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieEnginePhysicalBinding } from "../../physics/IAutoMovieEnginePhysicalBinding";
import { bindPhysicalWorld } from "../physical-simulation/bindPhysicalWorld";
import type { IXpbdWorldBuilder } from "../xpbd-world/IXpbdWorldBuilder";
import { XpbdWorldRuntime } from "../xpbd-world/XpbdWorldRuntime";
import type { IPhysicalSettlingContext } from "./IPhysicalSettlingContext";
import { preparePhysicalSettle } from "./preparePhysicalSettle";
import { preparePhysicalSettledMembership } from "./preparePhysicalSettledMembership";
import { preparePhysicalSettledReach } from "./preparePhysicalSettledReach";
import { preparePhysicalWake } from "./preparePhysicalWake";
import { restorePhysicalSettledBodies } from "./restorePhysicalSettledBodies";

const RATE: number = 120;
const DURATION: number = 2 / RATE;
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function pose(x: number): IAutoMovieRigidTransform {
  return {
    position: { x, y: 1, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
}

function body(id: string, x: number): IAutoMoviePhysicalSimulationInput.IBody {
  return PhysicalFixtures.body(id, PhysicalFixtures.sphere(), DURATION, pose(x));
}

function prepare(
  bodies: IAutoMoviePhysicalSimulationInput.IBody[],
): IPhysicalSettlingContext {
  const input: IAutoMoviePhysicalSimulationInput.IInput =
    PhysicalFixtures.input(bodies, DURATION);
  input.settleDuration = 0;
  input.contactTolerance = 1e-6;
  const world: IXpbdWorldBuilder = build(input.gravity);
  const bound: IAutoMovieEnginePhysicalBinding = bindPhysicalWorld(
    world,
    input,
    false,
  );
  return {
    world,
    input,
    bound,
    membership: preparePhysicalSettledMembership(bound),
    contacts: [],
    recovery: {},
  };
}

/** A world of the internal runtime over plain arrays; spheres add no joint. */
function build(gravity: IAutoMovieVector3): IXpbdWorldBuilder {
  const owner: ConstructorParameters<typeof XpbdWorldRuntime>[0] = {
    gravity,
    bodies: [],
    colliders: [],
    joints: [],
    timestep: 1 / 60,
    allowedError: 0.001,
    contactFrequency: 30,
    adoptJoint: (): void => {
      throw new Error("Settling sphere fixtures add no joint");
    },
  };
  const runtime: XpbdWorldRuntime = new XpbdWorldRuntime(owner, gravity);
  return {
    bodies: owner.bodies,
    colliders: owner.colliders,
    joints: owner.joints,
    createBody: runtime.createBody.bind(runtime),
    createCollider: runtime.createCollider.bind(runtime),
    createJoint: runtime.createJoint.bind(runtime),
  };
}

/** Every collider's bounds at its current pose, by creation index. */
function boxes(
  context: IPhysicalSettlingContext,
): IAutoMoviePhysicalShapeBounds.IResult[] {
  return context.world.colliders.map((collider) => collider.bounds());
}

function slotReads(bound: IAutoMovieEnginePhysicalBinding): () => number {
  let reads: number = 0;
  for (let at: number = 0; at < bound.settled.length; at++) {
    let value: IAutoMovieEnginePhysicalBinding["settled"][number] =
      bound.settled[at];
    Object.defineProperty(bound.settled, at, {
      enumerable: true,
      get(): IAutoMovieEnginePhysicalBinding["settled"][number] {
        reads++;
        return value;
      },
      set(next: IAutoMovieEnginePhysicalBinding["settled"][number]): void {
        value = next;
      },
    });
  }
  return (): number => reads;
}

test("wake and reach do not read held slots on sixteen substeps without settled owners (#4740)", (): void => {
  const context: IPhysicalSettlingContext = prepare(
    Array.from({ length: 32 }, (_, at: number) => body("owner-" + at, at)),
  );
  const reads: () => number = slotReads(context.bound);
  const wake: ReturnType<typeof preparePhysicalWake> = preparePhysicalWake(context);
  const reach: ReturnType<typeof preparePhysicalSettledReach> =
    preparePhysicalSettledReach(context);
  const before: number = reads();

  for (let substep: number = 1; substep <= 16; substep++) {
    wake(1, substep, substep / (16 * RATE));
    reach(boxes(context));
    assert.equal(context.membership.size, 0);
  }

  assert.equal(reads() - before, 0, "held slot visits");
  assert.equal(context.bound.segments[31]![0]!.isDynamic(), true);
});

test("restore preserves owner order when two impulses wake settled bodies together", (): void => {
  const context: IPhysicalSettlingContext = prepare([
    body("first", 0),
    body("middle", 1),
    body("last", 2),
  ]);
  const { bound, input, membership }: IPhysicalSettlingContext = context;
  for (const [at, id] of [[0, "first"], [2, "last"]] as const) {
    bound.segments[at]![0]!.setDynamic(false);
    bound.dynamic[at] = [];
    input.impulses.push({
      step: 2,
      body: id,
      bone: "root",
      point: pose(at + 0.25).position,
      impulse: { x: 1, y: 0, z: 0 },
    });
  }
  function held(x: number): IAutoMoviePhysicalSegmentState {
    return { ...pose(x), velocity: { ...ZERO }, angularVelocity: { ...ZERO } };
  }
  const checkpoint: IAutoMoviePhysicalControllerCheckpoint = {
    contactCount: 0,
    episodes: [],
    active: [],
    softened: [],
    settled: { last: { root: held(2.25) }, first: { root: held(0.25) } },
    still: [["middle", 2]],
  };
  restorePhysicalSettledBodies(bound, checkpoint, membership);
  assert.equal(membership.size, 2);
  assert.deepEqual(bound.dynamic, [["root"], ["root"], ["root"]]);
  assert.deepEqual(bound.still, [0, 2, 0]);
  checkpoint.settled!.first!.root!.position.x = 99;

  const sampled: string[] = [];
  context.prepareReleaseSampler = (id) => (target, _contacts, _time, released) => {
    sampled.push(id);
    return { target, released: released || id !== "middle" };
  };
  const wake: ReturnType<typeof preparePhysicalWake> = preparePhysicalWake(context);
  wake(1, 2, 1 / RATE);
  assert.deepEqual(sampled, ["first", "last"]);
  assert.deepEqual(bound.contactReleaseOrder, [0, 2]);
  assert.equal(membership.size, 2);

  wake(2, 1, 1.0625 / RATE);

  assert.equal(membership.size, 0);
  assert.deepEqual(sampled, ["first", "last", "first", "last"]);
  assert.deepEqual(bound.contactReleaseOrder, [0, 2]);
  assert.deepEqual(bound.settled, [undefined, undefined, undefined]);
  assert.equal(bound.segments[0]![0]!.isDynamic(), true);
  assert.equal(bound.segments[2]![0]!.isDynamic(), true);
  assert.deepEqual(bound.segments[0]![0]!.translation(), pose(0.25).position);
  assert.deepEqual(bound.segments[2]![0]!.translation(), pose(2.25).position);
});

test("a kinematic driver's predicted reach wakes both owners of a settled island", (): void => {
  const driver: IAutoMoviePhysicalSimulationInput.IBody = body("driver", 2);
  driver.mode = { kind: "kinematic" };
  const context: IPhysicalSettlingContext = prepare([
    body("near", 0),
    body("far", 0.15),
    driver,
  ]);
  const { bound, membership }: IPhysicalSettlingContext = context;
  const settle: ReturnType<typeof preparePhysicalSettle> =
    preparePhysicalSettle(context);
  const reach: ReturnType<typeof preparePhysicalSettledReach> =
    preparePhysicalSettledReach(context);
  settle(1, 1 / RATE);

  assert.equal(membership.size, 2);
  assert.deepEqual(bound.settled.map((held) => held?.root?.position), [
    pose(0).position,
    pose(0.15).position,
    undefined,
  ]);
  assert.deepEqual(
    bound.segments.map(([rigid]) => rigid!.isDynamic()),
    [false, false, false],
  );

  // A 0.1 m radius reaches x=0.15, while the other sphere is 0.3 m away.
  const next: IAutoMovieRigidTransform = pose(0.3);
  bound.segments[2]![0]!.place(next.position, next.rotation);
  reach(boxes(context));

  assert.equal(membership.size, 0);
  assert.deepEqual(bound.settled, [undefined, undefined, undefined]);
  assert.deepEqual(
    bound.segments.map(([rigid]) => rigid!.isDynamic()),
    [true, true, false],
  );
  assert.deepEqual(bound.segments.map(([rigid]) => rigid!.translation()), [
    pose(0).position,
    pose(0.15).position,
    pose(0.3).position,
  ]);
});

test("settle reads no final-frame bounds of an owner already settled (#4739)", (): void => {
  const driver: IAutoMoviePhysicalSimulationInput.IBody = body("driver", 2);
  driver.mode = { kind: "kinematic" };
  const context: IPhysicalSettlingContext = prepare([
    body("near", 0),
    body("far", 0.15),
    driver,
  ]);
  const settle: ReturnType<typeof preparePhysicalSettle> =
    preparePhysicalSettle(context);
  settle(1, 1 / RATE);
  assert.equal(context.membership.size, 2);

  // Count each collider's bounds reads from here on.
  const reads: number[] = context.world.colliders.map(() => 0);
  context.world.colliders.forEach((collider, at: number): void => {
    const bounds = collider.bounds.bind(collider);
    collider.bounds = () => {
      ++reads[at]!;
      return bounds();
    };
  });
  settle(2, 2 / RATE);

  context.world.colliders.forEach((collider, at: number): void => {
    const owner: number = context.bound.owners[collider.handle] ?? -1;
    if (owner >= 0 && context.bound.settled[owner] !== undefined)
      assert.equal(reads[at], 0, `settled collider ${at}`);
  });
  assert.equal(context.membership.size, 2);
});

test("one reach wakes a reverse sleeping chain from its far end, reading each box once (#4737)", (): void => {
  // Five 0.1 m spheres 0.15 m apart touch in a chain; the driver starts away.
  const driver: IAutoMoviePhysicalSimulationInput.IBody = body("driver", 3);
  driver.mode = { kind: "kinematic" };
  const context: IPhysicalSettlingContext = prepare([
    ...[0, 1, 2, 3, 4].map((at: number) => body(`link-${at}`, 0.15 * at)),
    driver,
  ]);
  const settle: ReturnType<typeof preparePhysicalSettle> =
    preparePhysicalSettle(context);
  const reach: ReturnType<typeof preparePhysicalSettledReach> =
    preparePhysicalSettledReach(context);
  settle(1, 1 / RATE);
  assert.equal(context.membership.size, 5);

  // The driver reaches only the last link.
  const next: IAutoMovieRigidTransform = pose(0.75);
  context.bound.segments[5]![0]!.place(next.position, next.rotation);
  const read: number[] = context.world.colliders.map(() => 0);
  const measured: IAutoMoviePhysicalShapeBounds.IResult[] = boxes(context);
  const counted: IAutoMoviePhysicalShapeBounds.IResult[] = new Proxy(measured, {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/.test(key)) ++read[Number(key)]!;
      return Reflect.get(target, key, receiver);
    },
  });
  reach(counted);

  assert.equal(context.membership.size, 0);
  assert.deepEqual(
    context.bound.segments.map(([rigid]) => rigid!.isDynamic()),
    [true, true, true, true, true, false],
  );
  assert.deepEqual(
    read,
    context.world.colliders.map((collider): number =>
      context.bound.colliders[collider.handle]?.body === "floor" ? 0 : 1,
    ),
  );
});
