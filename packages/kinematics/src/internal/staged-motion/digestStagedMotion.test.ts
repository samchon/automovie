import type { IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { digestStagedMotion } from "./digestStagedMotion";

function makeMotion(overrides?: {
  readonly bodyId?: string;
  readonly digest?: string;
  readonly coeff0?: number;
  readonly rigDigest?: string;
  readonly extraSamples?: number;
}): IAutoMovieStagedMotion {
  const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: GROUND_RIG }));
  const count: number = overrides?.extraSamples ?? 1;
  const times: Float64Array = Float64Array.from({ length: count + 1 }, (_, i) => i);
  const coefficients: Float64Array = new Float64Array(4 * count);
  coefficients[0] = overrides?.coeff0 ?? 0;
  return {
    type: "staged-motion",
    staging: "unit-staging",
    digest: overrides?.digest ?? "sha256:placeholder",
    interval: { start: 0, end: count },
    gravity: { x: 0, y: 0, z: 0 },
    instants: [],
    curves: [
      {
        kind: "scalar",
        width: 1,
        times,
        coefficients,
      },
    ],
    bodies: [
      {
        id: overrides?.bodyId ?? "deck",
        rig: overrides?.rigDigest !== undefined ? { ...rig, digest: overrides.rigDigest } : rig,
        exists: [{ start: 0, end: count }],
        placements: [],
        coordinates: Int32Array.of(0),
        still: Float64Array.of(0),
        loose: [],
      },
    ],
    orders: [],
    relations: [],
    events: [],
  };
}

describe("digestStagedMotion", (): void => {
  test("ignores top-level digest, substitutes body rig digest, canonicalizes -0 and key order, and detects 1-ULP and UTF-8 changes", (): void => {
    const base: IAutoMovieStagedMotion = makeMotion({ digest: "sha256:first", coeff0: 0 });
    const dBase: string = digestStagedMotion(base);
    assert.ok(dBase.startsWith("sha256:") && dBase.length === 7 + 64);

    // Changing top-level `digest` or key insertion order leaves the digest identical.
    assert.equal(digestStagedMotion(makeMotion({ digest: "sha256:other", coeff0: 0 })), dBase);
    const reordered: IAutoMovieStagedMotion = {
      events: base.events,
      relations: base.relations,
      orders: base.orders,
      bodies: base.bodies,
      curves: base.curves,
      instants: base.instants,
      gravity: { z: 0, y: 0, x: 0 },
      interval: { end: 1, start: 0 },
      digest: "sha256:reordered",
      staging: base.staging,
      type: base.type,
    };
    assert.equal(digestStagedMotion(reordered), dBase);

    // Canonical -0 vs +0 in scalar number fields match.
    const negZeroGravity: IAutoMovieStagedMotion = {
      ...base,
      gravity: { x: -0, y: -0, z: -0 },
    };
    assert.equal(digestStagedMotion(negZeroGravity), dBase);

    // Changing rig.digest changes motion digest.
    assert.notEqual(digestStagedMotion(makeMotion({ rigDigest: "sha256:different-rig" })), dBase);

    // 1-ULP change in typed-array coefficients changes digest.
    const oneUlp: IAutoMovieStagedMotion = makeMotion({ coeff0: 1 });
    const oneUlpPlus: IAutoMovieStagedMotion = makeMotion({ coeff0: 1 + Number.EPSILON });
    assert.notEqual(digestStagedMotion(oneUlp), digestStagedMotion(oneUlpPlus));

    // UTF-8 multi-byte, astral surrogate pair, and lone surrogates all hash deterministically and distinctly.
    const utf8Cases: readonly string[] = [
      "ascii",
      "caf\u00e9",
      "\ud55c\uad6d\uc5b4",
      "\ud83d\ude80",
      "lone-high-\ud800-tail",
      "lone-low-\udc00-tail",
    ];
    const digests: string[] = utf8Cases.map((bodyId) => digestStagedMotion(makeMotion({ bodyId })));
    // Lone high and lone low both map to U+FFFD at the same position when surrounding text matches,
    // while distinct strings produce distinct digests.
    assert.equal(new Set(digests.slice(0, 4)).size, 4);
    assert.equal(digests[4], digestStagedMotion(makeMotion({ bodyId: "lone-high-\ufffd-tail" })));
    assert.equal(digests[5], digestStagedMotion(makeMotion({ bodyId: "lone-low-\ufffd-tail" })));
  });

  test("reused buffer stays isolated across growth (>8 KiB), shrink, throwing getter, and re-entrant call", (): void => {
    const small: IAutoMovieStagedMotion = makeMotion({ bodyId: "small", extraSamples: 1 });
    const large: IAutoMovieStagedMotion = makeMotion({ bodyId: "large", extraSamples: 1024 });
    const expectedSmall: string = digestStagedMotion(small);
    const expectedLarge: string = digestStagedMotion(large);

    // Grow shared buffer well beyond 8192 bytes, then digest small again.
    assert.equal(digestStagedMotion(large), expectedLarge);
    assert.equal(digestStagedMotion(small), expectedSmall);

    // Throwing property getter must release bufferInUse in finally.
    const broken: IAutoMovieStagedMotion = {
      ...small,
      get gravity(): IAutoMovieStagedMotion["gravity"] {
        throw new Error("getter-fail");
      },
    };
    assert.throws(() => digestStagedMotion(broken), /getter-fail/u);
    assert.equal(digestStagedMotion(small), expectedSmall);

    // Re-entrant nested digestStagedMotion inside a getter must not corrupt outer or inner result.
    let innerDigest: string = "";
    const reentrant: IAutoMovieStagedMotion = {
      ...small,
      get gravity(): IAutoMovieStagedMotion["gravity"] {
        innerDigest = digestStagedMotion(large);
        return small.gravity;
      },
    };
    assert.equal(digestStagedMotion(reentrant), expectedSmall);
    assert.equal(innerDigest, expectedLarge);
    assert.equal(digestStagedMotion(small), expectedSmall);
  });
});
