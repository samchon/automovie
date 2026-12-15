import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanConstructionProfile } from "./IHumanConstructionProfile";
import { createHumanConstructionProfile } from "./createHumanConstructionProfile";

describe("createHumanConstructionProfile", (): void => {
  test("initializes every counter and collection cleanly without sharing mutable state", (): void => {
    const first: IHumanConstructionProfile = createHumanConstructionProfile();
    const second: IHumanConstructionProfile = createHumanConstructionProfile();

    assert.deepEqual(first.stages, []);
    assert.deepEqual(first.phases, {});
    assert.deepEqual(first.families, []);
    assert.deepEqual(first.pieces, []);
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

    first.stages.push({ stage: "assemble", milliseconds: 1 });
    first.phases["leaf.swept"] = { exclusiveMs: 2, calls: 1 };
    first.families.push({ family: "synthetic", milliseconds: 3 });
    first.pieces.push({ owner: "synthetic.piece", vertices: 4, triangles: 2 });
    first.viewLoftsBuilt = 5;

    assert.equal(second.stages.length, 0);
    assert.deepEqual(second.phases, {});
    assert.equal(second.families.length, 0);
    assert.equal(second.pieces.length, 0);
    assert.equal(second.viewLoftsBuilt, 0);
  });
});
