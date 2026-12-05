import type {
  IAutoMoviePhysicalControllerCheckpoint,
  IAutoMoviePhysicalSegmentState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PhysicalFixtures } from "../../../../../test/src/features/internal/PhysicalFixtures";
import { assert, test } from "../../../../../test/src/support/unit";
import type { IAutoMovieEnginePhysicalBinding } from "../../physics/IAutoMovieEnginePhysicalBinding";
import { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { bindPhysicalWorld } from "../physical-simulation/bindPhysicalWorld";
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
  const world: AutoMovieEngineXpbdWorld = new AutoMovieEngineXpbdWorld(
    input.gravity,
  );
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

test("wake and reach do not read held slots on sixteen substeps without settled owners", (): void => {
  const context: IPhysicalSettlingContext = prepare(
    Array.from({ length: 32 }, (_, at: number) => body("owner-" + at, at)),
  );
  const reads: () => number = slotReads(context.bound);
  const wake: ReturnType<typeof preparePhysicalWake> = preparePhysicalWake(context);
  const reach: () => void = preparePhysicalSettledReach(context);
  const before: number = reads();

  for (let substep: number = 1; substep <= 16; substep++) {
    wake(1, substep, substep / (16 * RATE));
    reach();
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
  const reach: () => void = preparePhysicalSettledReach(context);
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
  reach();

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
