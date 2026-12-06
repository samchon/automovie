import type { IAutoMovieInteractionEvent } from "@automovie/interface";

import { vclose } from "../../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { ofHit } from "./ofHit";

function baseHit(
  overrides: Partial<IAutoMovieInteractionEvent> = {},
): IAutoMovieInteractionEvent {
  return {
    id: "hit-1",
    kind: "hit",
    source: "collisionSolver",
    time: 1.5,
    actor: "striker",
    target: "defender",
    object: null,
    point: { x: 0, y: 1.2, z: 0 },
    actionIndex: 0,
    reaction: null,
    ...overrides,
  };
}

describe("ofHit", () => {
  const receiver = { mass: 75, velocity: { x: 0, y: 0, z: 0 } };

  test("returns null when target is null or kinematic inputs are incomplete", () => {
    assert.equal(ofHit(baseHit({ target: null }), receiver), null);
    assert.equal(ofHit(baseHit({ mass: 2 }), receiver), null);
    assert.equal(ofHit(baseHit({ velocity: { x: 0, y: 0, z: 5 } }), receiver), null);
    assert.equal(
      ofHit(baseHit({ mass: 2, velocity: { x: 0, y: 0, z: 5 } }), receiver),
      null,
    );
  });

  test("preserves explicit impulse and maps region, bone, or default hips site", () => {
    const blast = ofHit(
      baseHit({ region: "sternum", impulse: { x: 0, y: 10, z: 40 } }),
      receiver,
    );
    assert.deepEqual(blast, {
      kind: "impulse",
      subject: "defender",
      at: { type: "region", region: "sternum" },
      time: 1.5,
      impulse: { x: 0, y: 10, z: 40 },
    });

    const boneHit = ofHit(
      baseHit({ bone: "head", impulse: { x: 5, y: 0, z: 0 } }),
      receiver,
    );
    assert.deepEqual(boneHit?.at, {
      type: "bone",
      bone: "head",
      point: { x: 0, y: 0, z: 0 },
    });

    const fallback = ofHit(
      baseHit({ impulse: { x: 1, y: 0, z: 0 } }),
      receiver,
    );
    assert.deepEqual(fallback?.at, {
      type: "bone",
      bone: "hips",
      point: { x: 0, y: 0, z: 0 },
    });
  });

  test("computes momentum loss m*(v - exit) and inelastic two-mass normal impulse when exit is absent", () => {
    const stuck = ofHit(
      baseHit({
        mass: 3,
        velocity: { x: 0, y: 0, z: 10 },
        exit: { x: 0, y: 0, z: 2 },
      }),
      receiver,
    );
    assert.ok(stuck !== null);
    assert.ok(vclose(stuck.impulse, { x: 0, y: 0, z: 24 }, 1e-12));

    // Two-mass inelastic collision along normal (0, 0, -1):
    // striker m = 25 kg moving +Z at 8 m/s hits stationary 75 kg receiver.
    // Reduced mass = (75 * 25) / (75 + 25) = 18.75 kg -> impulse on receiver = +150 N*s along +Z.
    const inelastic = ofHit(
      baseHit({
        mass: 25,
        velocity: { x: 0, y: 0, z: 8 },
        normal: { x: 0, y: 0, z: -1 },
      }),
      receiver,
    );
    assert.ok(inelastic !== null);
    assert.ok(vclose(inelastic.impulse, { x: 0, y: 0, z: 150 }, 1e-9));
  });
});
