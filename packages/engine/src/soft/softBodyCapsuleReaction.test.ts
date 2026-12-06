import type {
  IAutoMovieIndexedSoftCloth,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyObserver,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineSoftBody } from "./AutoMovieEngineSoftBody";

const DT: number = 1 / 4;
const RADIUS: number = 1 / 4;
const TOLERANCE: number = 1e-12;
// A triangle pinned at vertices 1 and 2; vertex 0 (2 kg) is free.
const DOMAIN: IAutoMovieIndexedSoftCloth = {
  type: "indexed-cloth",
  version: 1,
  units: "meter",
  id: "pinned-hem",
  rest: [0, 0, 0, 1, 0, 0, 1, 0, 1],
  indices: [0, 1, 2],
  mass: [2, 1, 1],
  solver: {
    fixedStepDuration: DT,
    gravity: { x: 0, y: 0, z: 0 },
    drag: 0,
    iterations: 4,
    stretchCompliance: 1 / 64,
    referenceSpeed: 1,
    maxSteps: 2,
  },
  anchors: [],
  states: [],
  colliders: [
    {
      kind: "body-capsule",
      id: "striker",
      actor: "carrier",
      capsule: { from: "leftLowerArm", to: "leftHand", radius: RADIUS },
    },
  ],
  wind: null,
  selfCollision: false,
  contact: null,
};

/** Pins at their rest positions (pin 1 at `pinX`) and a unit z capsule at `x`, centred at `centerZ`. */
function boundary(step: number, x: number, pinX: number = 1, centerZ: number = 0): IAutoMovieSoftBodyBoundarySample {
  return {
    step,
    anchors: [
      { particle: 1, position: { x: pinX, y: 0, z: 0 } },
      { particle: 2, position: { x: 1, y: 0, z: 1 } },
    ],
    capsules: [
      {
        id: "striker",
        from: { x, y: 0, z: centerZ - 1 / 2 },
        to: { x, y: 0, z: centerZ + 1 / 2 },
        radius: RADIUS,
      },
    ],
  };
}

/** A stepper whose striker capsule comes from the consumer, not a body. */
function external(domain: IAutoMovieIndexedSoftCloth = DOMAIN) {
  return AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries({ ...domain, colliders: [] }, null, ["striker"]);
}

describe("AutoMovieEngineSoftBody capsule reaction", (): void => {
  test("reports the capsule's opposite impulse after the step without changing the solve", (): void => {
    assert.ok(AutoMovieEngineSoftBody.validateSoftBodyDomain({ domain: DOMAIN }).success);
    const begin = AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries(DOMAIN);
    const linked = begin(boundary(0, -3 / 8));
    const prescribed = begin(boundary(0, -3 / 8));
    const bodyMass: number = 2;
    const entrySpeed: number = 3 / 4;
    let bodySpeed: number = entrySpeed;
    let receipt: IAutoMovieSoftBodyObserver.ICapsuleImpulse | undefined;
    let centered: IAutoMovieSoftBodyObserver.ICapsuleSpatialImpulse | undefined;
    let stepRead: number = 0;
    let linearRead: number = 0;
    linked.advance(boundary(1, -3 / 16), {
      step: (step): void => {
        stepRead = step;
      },
      capsuleImpulses: (step, impulses): void => {
        assert.deepEqual([step, stepRead, impulses.length], [1, 1, 1]);
        receipt = impulses[0];
        bodySpeed += receipt!.impulse.x / bodyMass;
        linearRead = step;
      },
      capsuleSpatialImpulses: (step, impulses): void => {
        assert.deepEqual([step, linearRead, impulses.length], [1, 1, 1]);
        centered = impulses[0];
      },
    });
    prescribed.advance(boundary(1, -3 / 16));
    const posed = linked.read();
    const unobserved = prescribed.read();
    // The capsule surface at -3/16 + 1/4 projects vertex 0 to x = 1/16.
    assert.equal(posed.contacts, 1);
    assert.ok(nclose(posed.positions[0]!, 1 / 16, TOLERANCE));
    assert.ok(nclose(posed.velocities[0]!, 1 / 4, TOLERANCE));
    assert.ok(posed.positions.every((value, i): boolean => nclose(value, unobserved.positions[i]!, TOLERANCE)));
    // 2 kg * 1/4 m/s back on the capsule: a 2 kg body slows from 3/4 to 1/2.
    assert.equal(receipt?.id, "striker");
    assert.ok(vclose(receipt!.impulse, { x: -1 / 2, y: 0, z: 0 }, TOLERANCE));
    assert.ok(nclose(bodySpeed, 1 / 2, TOLERANCE));
    assert.equal(centered?.id, "striker");
    assert.ok(vclose(centered!.impulse, { x: -1 / 2, y: 0, z: 0 }, TOLERANCE));
    assert.ok(vclose(centered!.angularImpulse, { x: 0, y: 0, z: 0 }, TOLERANCE));

    // Feeding the reaction back shortens both the capsule's and the cloth's travel.
    const linkedCenter: number = -3 / 16 + bodySpeed * DT;
    linked.advance(boundary(2, linkedCenter));
    prescribed.advance(boundary(2, -3 / 16 + entrySpeed * DT));
    assert.ok(nclose(linkedCenter, -1 / 16, TOLERANCE));
    assert.ok(nclose(linked.read().positions[0]!, 3 / 16, TOLERANCE));
    assert.ok(nclose(prescribed.read().positions[0]!, 1 / 4, TOLERANCE));
  });

  test("gives opposite world moments for a capsule centred above or below the contact", (): void => {
    for (const [centerZ, momentY] of [
      [1 / 4, 1 / 8],
      [-1 / 4, -1 / 8],
    ] as const) {
      const run = external()(boundary(0, -3 / 8));
      let result: readonly IAutoMovieSoftBodyObserver.ICapsuleSpatialImpulse[] = [];
      run.advance(boundary(1, -3 / 16, 1, centerZ), {
        step: (): void => {},
        capsuleSpatialImpulses: (_step, impulses): void => {
          result = impulses;
        },
      });
      assert.equal(result.length, 1);
      assert.equal(result[0]!.id, "striker");
      assert.ok(vclose(result[0]!.impulse, { x: -1 / 2, y: 0, z: 0 }, TOLERANCE));
      assert.ok(vclose(result[0]!.angularImpulse, { x: 0, y: momentY, z: 0 }, TOLERANCE));
      assert.ok(nclose(run.read().positions[0]!, 1 / 16, TOLERANCE));
    }
  });

  test("sums two contacts of unequal mass into one receipt with their signed moments", (): void => {
    const pairBoundary = (step: number, x: number): IAutoMovieSoftBodyBoundarySample => {
      const sample = boundary(step, x, 1, 1 / 2);
      return { ...sample, anchors: sample.anchors.slice(0, 1) };
    };
    const pair = external({ ...DOMAIN, rest: [0, 0, 0, 1, 0, 0, 0, 0, 1] })(pairBoundary(0, -3 / 8));
    let impulses: readonly IAutoMovieSoftBodyObserver.ICapsuleSpatialImpulse[] = [];
    pair.advance(pairBoundary(1, -3 / 16), {
      step: (): void => {},
      capsuleSpatialImpulses: (_step, received): void => {
        impulses = received;
      },
    });
    assert.equal(impulses.length, 1);
    assert.equal(impulses[0]!.id, "striker");
    assert.ok(vclose(impulses[0]!.impulse, { x: -3 / 4, y: 0, z: 0 }, TOLERANCE));
    assert.ok(vclose(impulses[0]!.angularImpulse, { x: 0, y: 1 / 8, z: 0 }, TOLERANCE));
  });

  test("carries the cloth with a moved pin and reports its pull without body contact", (): void => {
    const pinned = external()(boundary(0, -2));
    let pull: IAutoMovieVector3 | undefined;
    let contacts: number = -1;
    let moments: number = -1;
    pinned.advance(boundary(1, -2, 9 / 8), {
      step: (_step, _positions, _velocities, loads): void => {
        pull = loads[1];
      },
      capsuleImpulses: (_step, impulses): void => {
        contacts = impulses.length;
      },
      capsuleSpatialImpulses: (_step, impulses): void => {
        moments = impulses.length;
      },
    });
    const moved = pinned.read();
    assert.ok(nclose(moved.positions[3]!, 9 / 8, TOLERANCE));
    assert.ok(nclose(moved.velocities[3]!, 0, TOLERANCE));
    assert.ok(moved.positions[0]! > 0);
    assert.ok(pull !== undefined && pull.x < 0);
    assert.deepEqual([contacts, moments], [0, 0]);
  });
});
