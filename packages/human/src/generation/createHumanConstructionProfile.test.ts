import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanConstructionProfile } from "./IHumanConstructionProfile";
import { createHumanConstructionProfile } from "./createHumanConstructionProfile";

describe("createHumanConstructionProfile", (): void => {
  test("initializes every counter and collection cleanly without sharing mutable state", (): void => {
    const first: IHumanConstructionProfile = createHumanConstructionProfile();
    const second: IHumanConstructionProfile = createHumanConstructionProfile();

    assert.ok(Array.isArray(first.stages));
    assert.equal(first.stages.length, 0);
    assert.deepEqual(Object.keys(first.phases), []);
    assert.ok(Array.isArray(first.families));
    assert.equal(first.families.length, 0);
    assert.ok(Array.isArray(first.pieces));
    assert.equal(first.pieces.length, 0);
    assert.equal(first.resolverReads, 0);
    assert.equal(first.resolverHits, 0);
    assert.equal(first.uniqueResolvers, 0);
    assert.equal(first.viewLoftsBuilt, 0);
    assert.equal(first.viewLoftsCached, 0);
    assert.equal(first.rootRegisterCalls, 0);
    assert.equal(first.rootRegisterCacheHits, 0);
    assert.equal(first.digitNailsBuilt, 0);
    assert.equal(first.digitNailsCacheHits, 0);
    assert.equal(first.eyeGlobesReflected, 0);
    assert.equal(first.clusterCache, undefined);

    const stageSample: IHumanConstructionProfile["stages"][number] = {
      stage: "assemble",
      milliseconds: 1,
    };
    const familySample: IHumanConstructionProfile["families"][number] = {
      family: "synthetic",
      milliseconds: 3,
      sweptMs: 1,
      domedMs: 0.5,
      foldedMs: 0.5,
      partMs: 1,
      stationsIn: 8,
      stationsSwept: 6,
      stationsDomed: 6,
      stationsOut: 4,
      loftsBuilt: 2,
      reusedProbePart: true,
      reusedProbeLoft: false,
      skippedTurnScan: true,
      reusedCluster: true,
    };
    const pieceSample: IHumanConstructionProfile["pieces"][number] = {
      owner: "synthetic.piece",
      vertices: 4,
      triangles: 2,
    };
    first.stages.push(stageSample);
    first.phases["leaf.swept"] = { exclusiveMs: 2, calls: 1 };
    first.families.push(familySample);
    first.pieces.push(pieceSample);
    first.resolverReads = 10;
    first.resolverHits = 7;
    first.uniqueResolvers = 2;
    first.viewLoftsBuilt = 5;
    first.viewLoftsCached = 3;
    first.rootRegisterCalls = 4;
    first.rootRegisterCacheHits = 2;
    first.digitNailsBuilt = 6;
    first.digitNailsCacheHits = 3;
    first.eyeGlobesReflected = 1;
    first.clusterCache = {
      leafHits: 1,
      leafMisses: 2,
      nailHits: 0,
      nailMisses: 1,
      rootRegisterHits: 0,
      rootRegisterMisses: 1,
      trunkLoftHits: 1,
      trunkLoftMisses: 0,
      mouthCutHits: 1,
      mouthCutMisses: 0,
      eyeCutHits: 1,
      eyeCutMisses: 0,
    };

    assert.equal(second.stages.length, 0);
    assert.deepEqual(Object.keys(second.phases), []);
    assert.equal(second.families.length, 0);
    assert.equal(second.pieces.length, 0);
    assert.equal(second.resolverReads, 0);
    assert.equal(second.resolverHits, 0);
    assert.equal(second.uniqueResolvers, 0);
    assert.equal(second.viewLoftsBuilt, 0);
    assert.equal(second.viewLoftsCached, 0);
    assert.equal(second.rootRegisterCalls, 0);
    assert.equal(second.rootRegisterCacheHits, 0);
    assert.equal(second.digitNailsBuilt, 0);
    assert.equal(second.digitNailsCacheHits, 0);
    assert.equal(second.eyeGlobesReflected, 0);
    assert.equal(second.clusterCache, undefined);
  });
});
