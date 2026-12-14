import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { IAutoMovieSoftBodyDomain } from "@automovie/interface";

import { AutoMovieCoreSoftBody } from "./AutoMovieCoreSoftBody";

type Boundary = Pick<IAutoMovieSoftBodyDomain, "id" | "anchors" | "colliders">;

const RAIL: IAutoMovieSoftBodyDomain["anchors"][number] = { id: "rail", particle: 0, position: { x: 0, y: 1, z: 0 } };

/** A domain whose anchor follows an actor's bone. */
function bound(id: string): Boundary {
  return {
    id,
    anchors: [
      {
        id: "shoulder",
        particle: 0,
        position: null,
        binding: { kind: "actor-bone", actor: "actor", bone: "leftShoulder", offset: { x: 0, y: 0, z: 0 } },
      },
    ],
    colliders: [],
  };
}

/** A statically anchored domain against an actor's body capsule. */
function capsule(id: string): Boundary {
  return {
    id,
    anchors: [RAIL],
    colliders: [{ kind: "body-capsule", id: "torso", actor: "actor", capsule: { from: "hips", to: "head", radius: 0.25 } }],
  };
}

/** A statically anchored domain with no collider. */
function still(id: string): Boundary {
  return { id, anchors: [RAIL], colliders: [] };
}

describe("AutoMovieCoreSoftBody live wearable selection", () => {
  it("treats bound anchors and body capsules as moving boundaries and static ones as not", () => {
    const ball: Boundary = {
      ...still("ball"),
      colliders: [{ kind: "sphere", id: "ball", center: { x: 0, y: 0, z: 0 }, radius: 0.5 }],
    };
    assert.deepEqual(
      [bound("cape"), capsule("coat"), still("flag"), ball].map(AutoMovieCoreSoftBody.productionSoftBodyUsesMovingBoundary),
      [true, true, false, false],
    );
  });

  it("reads the authored list in order and refuses a repeated id", () => {
    assert.deepEqual(AutoMovieCoreSoftBody.readProductionLiveWearableSoftBodies(["coat", "cape"]), ["coat", "cape"]);
    assert.deepEqual(AutoMovieCoreSoftBody.readProductionLiveWearableSoftBodies([]), []);
    assert.throws(() => AutoMovieCoreSoftBody.readProductionLiveWearableSoftBodies(["coat", "coat"]), {
      message:
        'the live wearable soft-body selection repeats domain id "coat".',
    });
  });

  it("gives a shot its selected moving domains with authored slots, skipping ids it lacks", () => {
    const domains: Boundary[] = [bound("cape"), capsule("coat"), still("flag")];
    assert.deepEqual(
      AutoMovieCoreSoftBody.selectProductionLiveWearableSoftBodies(domains, ["coat", "ghost", "cape"]).map((item) => [
        item.domain.id,
        item.subjectIndex,
        item.maxSubjects,
      ]),
      [
        ["coat", 0, 3],
        ["cape", 2, 3],
      ],
    );
    assert.deepEqual(AutoMovieCoreSoftBody.selectProductionLiveWearableSoftBodies([still("flag")], []), []);
  });

  it("refuses repeated domains and live or static contradictions", () => {
    const domains: Boundary[] = [bound("cape"), capsule("coat"), still("flag")];
    assert.throws(() => AutoMovieCoreSoftBody.selectProductionLiveWearableSoftBodies([still("flag"), still("flag")], []), {
      message: /Compiled soft-body domain ids must be unique\./,
    });
    assert.throws(() => AutoMovieCoreSoftBody.selectProductionLiveWearableSoftBodies(domains, ["coat"]), {
      message: /Live wearable soft body "cape" declares a moving boundary but the live wearable soft-body selection does not select it\./,
    });
    assert.throws(() => AutoMovieCoreSoftBody.selectProductionLiveWearableSoftBodies(domains, ["coat", "cape", "flag"]), {
      message: /Live wearable soft body "flag" is selected for a live solve but declares no moving boundary\./,
    });
  });
});
