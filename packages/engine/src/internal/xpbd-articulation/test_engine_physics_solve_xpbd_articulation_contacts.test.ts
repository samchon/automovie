import {
  AutoMovieEngineXpbdArticulation,
  AutoMovieEngineXpbdCollider,
  AutoMovieEngineXpbdSupportRows,
  AutoMovieEngineXpbdWorld,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

/** How far a solved impulse may miss its closed form, N s. */
const IMPULSE: number = 1e-6;

/** How far an infeasible hold's nearest point may miss it, N s. */
const NEAREST: number = 1e-4;

/** The origin. */
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

export function test_engine_physics_solve_xpbd_articulation_contacts(): void {
  // 1-2. The bound's seams, three own axes of cap 100.
  function bounded(input: {
    given: number;
    bound: number;
    normal: number;
    tangent: number;
  }): number[] | null {
    return AutoMovieEngineXpbdSupportRows.cascade({
      k: [
        [1, 0, 0, -1, 0, 0],
        [0, 1, 0, 0, -1, 0],
        [0, 0, 1, 0, 0, -1],
      ],
      u: [0, 0, 0],
      columns: [
        [0, 1, 0, 0, 0, 0],
        [1, 0, 0, 0, 0, 0],
        [0, 0, 1, 0, 0, 0],
        [0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0],
      ],
      target: [input.tangent, input.normal, 0, 0, 0, 0],
      set: patch(0.5, input.given),
      actuators: [0, 1, 2].map((edge: number) => ({
        edge,
        axis: 0,
        cap: 100,
        reverse: 100,
      })),
      motion: [],
      bounds: [{ rows: [0], impulse: input.bound }],
      warm: { first: [], second: [] },
    });
  }
  const room: number = AutoMovieEngineXpbdArticulation.prepareRoom(1 / 480)({
    force: 100,
    given: 3,
  });
  assert.ok(
    [0, 2].every((asked: number): boolean => {
    const x = bounded({ given: 3, bound: room, normal: asked, tangent: 0 });
    return x !== null && Math.abs(x[0]!) <= IMPULSE;
}),
    "an entering bound keeps the impact",
  );
  const held = bounded({ given: 0, bound: 4, normal: 8, tangent: 10 });
  assert.ok(
    held !== null &&
    Math.abs(held[0]! - 4) <= IMPULSE &&
    Math.abs(held[1]! - 2) <= IMPULSE,
    "a hold at its bound and its cone's edge",
  );

  // 3-4. The levels, two axes on one normal row.
  function shared(gap: number, cap: number): number[] | null {
    return AutoMovieEngineXpbdSupportRows.cascade({
      k: [
        [1, 0, 0, -1, -1],
        [0, 1, 0, 0, 0],
        [0, 0, 1, 0, 0],
      ],
      u: [gap, 0, 0],
      columns: [
        [0, 1, 0, 0, 0, 0],
        [1, 0, 0, 0, 0, 0],
        [0, 0, 1, 0, 0, 0],
        [0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0],
      ],
      target: [0, 5, 0, 0, 0, 0],
      set: patch(1, 0),
      actuators: [0, 1].map((edge: number) => ({
        edge,
        axis: 0,
        cap,
        reverse: cap,
      })),
      motion: [{ weights: [0, 0, 0, 1, -1], value: 1 }],
      warm: { first: [], second: [] },
    });
  }
  const free = shared(0, 100);
  assert.ok(
    free !== null &&
    Math.abs(free[0]! - 5) <= IMPULSE &&
    Math.abs(free[3]! - 3) <= IMPULSE &&
    Math.abs(free[4]! - 2) <= IMPULSE,
    "the motion within the wrench's freedom",
  );
  const capped = shared(10, 2);
  assert.ok(
    capped !== null &&
    Math.abs(capped[0]!) <= NEAREST &&
    Math.abs(capped[3]! - 2) <= NEAREST &&
    Math.abs(capped[4]! - 2) <= NEAREST,
    "an unmeetable hold kept as nearly as it can be",
  );
}

/**
 * One floor patch at the origin, its normal row and two tangential rows, with
 * its friction and the normal the contact passes already gave.
 */
function patch(
  friction: number,
  given: number,
): AutoMovieEngineXpbdSupportRows.IInput["set"] {
  const world: AutoMovieEngineXpbdWorld = new AutoMovieEngineXpbdWorld(ORIGIN);
  const identity = { position: ORIGIN, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const floor: AutoMovieEngineXpbdCollider = world.createCollider(
    world.createBody(false, identity),
    {
      id: "floor",
      material: "floor",
      kind: "box",
      halfExtents: { x: 1, y: 0.1, z: 1 },
      transform: identity,
    },
    1,
    0,
    false,
  );
  const contact: AutoMovieEngineXpbdWorld.IContact = {
    a: floor,
    b: floor,
    pair: 0,
    normal: { x: 0, y: 1, z: 0 },
    localA: ORIGIN,
    localB: ORIGIN,
    friction,
    restitution: 0,
    normalLambda: 0,
    tangentLambda: ORIGIN,
    tangentImpulse: 0,
    frictionImpulse: ORIGIN,
    twistRadius: 0,
    twistLambda: 0,
    twistImpulse: 0,
    approach: 0,
    separation: 0,
    detected: 0,
    velocityImpulse: 0,
  };
  function row(
    direction: IAutoMovieVector3,
    lower?: number,
  ): AutoMovieEngineXpbdArticulation.IRow {
    return {
      state: 1,
      point: ORIGIN,
      direction,
      ...(lower === undefined ? {} : { lower }),
      velocity: 0,
      contact,
    };
  }
  return {
    rows: [
      row({ x: 0, y: 1, z: 0 }, -given),
      row({ x: 1, y: 0, z: 0 }),
      row({ x: 0, y: 0, z: 1 }),
    ],
    patches: [
      {
        friction,
        normal: given,
        prior: { first: 0, second: 0 },
        normals: [0],
        tangents: [1, 2],
      },
    ],
  };
}
