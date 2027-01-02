import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { digestRig } from "./digestRig";

function makeRig(options?: {
  readonly id?: string;
  readonly location?: { readonly file: string; readonly line: number; readonly column: number };
  readonly drawn?: number;
  readonly meshOffset?: number;
  readonly meshVertices?: number;
}): IAutoMovieRig {
  const vertexCount: number = options?.meshVertices ?? 0;
  const solids: IAutoMovieRig["links"][number]["solids"] =
    options?.meshOffset !== undefined || vertexCount > 0
      ? [
          {
            kind: "mesh",
            id: "hull",
            material: "default",
            transform: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
            positions: Float64Array.from(
              { length: Math.max(9, vertexCount * 3) },
              (_, i) => i + (options?.meshOffset ?? 0),
            ),
            indices: Uint32Array.of(0, 1, 2),
            closed: false,
          },
        ]
      : [];

  return {
    type: "rig",
    id: options?.id ?? "unit-rig",
    ...(options?.location !== undefined ? { location: options.location } : {}),
    links: [
      {
        id: "root",
        mass: null,
        solids,
        ...(options?.drawn !== undefined ? { drawn: options.drawn } : {}),
      },
    ],
    joints: [],
  };
}

describe("digestRig", (): void => {
  test("omits location, separates drawn margin from structure, and preserves explicit structure", (): void => {
    const plain: IAutoMovieRig = makeRig();
    const dPlain = digestRig(plain);
    assert.ok(dPlain.digest.startsWith("sha256:") && dPlain.digest.length === 7 + 64);
    assert.equal(dPlain.structure, undefined);

    // Changing source location must not change the rig digest.
    const moved = digestRig(makeRig({ location: { file: "a.ts", line: 12, column: 3 } }));
    assert.equal(moved.digest, dPlain.digest);

    // A rig with `drawn` produces both `digest` and `structure`; editing only `drawn` keeps `structure` identical.
    const drawnA = digestRig(makeRig({ drawn: 0.01 }));
    const drawnB = digestRig(makeRig({ drawn: 0.25 }));
    assert.ok(drawnA.structure !== undefined && drawnB.structure !== undefined);
    assert.notEqual(drawnA.digest, drawnB.digest);
    assert.equal(drawnA.structure, drawnB.structure);
    assert.equal(drawnA.structure, dPlain.digest);

    // Supplying an explicit structure string reuses it verbatim.
    const explicit = digestRig(makeRig({ drawn: 0.01 }), "sha256:explicit-structure");
    assert.equal(explicit.digest, drawnA.digest);
    assert.equal(explicit.structure, "sha256:explicit-structure");
  });

  test("canonicalizes -0 and key order while distinguishing 1-ULP typed-array edits and UTF-8 names", (): void => {
    const a: IAutoMovieRig = {
      type: "rig",
      id: "canon",
      links: [{ id: "root", mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 1, y: 1, z: 1 }, products: { x: 0, y: 0, z: 0 } }, solids: [] }],
      joints: [],
    };
    const b: IAutoMovieRig = {
      joints: [],
      links: [{ solids: [], mass: { products: { z: -0, y: -0, x: -0 }, moments: { z: 1, y: 1, x: 1 }, centre: { z: -0, y: -0, x: -0 }, mass: 1 }, id: "root" }],
      id: "canon",
      type: "rig",
    };
    assert.equal(digestRig(a).digest, digestRig(b).digest);

    // 1-ULP sensitivity in Float64Array mesh positions.
    const ulpA = digestRig(makeRig({ meshOffset: 1 }));
    const ulpB = digestRig(makeRig({ meshOffset: 1 + Number.EPSILON }));
    assert.notEqual(ulpA.digest, ulpB.digest);

    // UTF-8 multi-byte, emoji surrogate pair, and lone surrogates.
    const utf8 = [
      digestRig(makeRig({ id: "caf\u00e9" })).digest,
      digestRig(makeRig({ id: "\ud55c\uad6d\uc5b4" })).digest,
      digestRig(makeRig({ id: "\ud83d\ude80" })).digest,
    ];
    assert.equal(new Set(utf8).size, 3);
    assert.equal(
      digestRig(makeRig({ id: "x\ud800y" })).digest,
      digestRig(makeRig({ id: "x\ufffdy" })).digest,
    );
  });

  test("reused buffer stays isolated across growth (>8 KiB), shrink, throwing getter, and re-entrant call", (): void => {
    const small: IAutoMovieRig = makeRig({ id: "small" });
    const large: IAutoMovieRig = makeRig({ id: "large", meshVertices: 1024 });
    const expectedSmall = digestRig(small);
    const expectedLarge = digestRig(large);

    assert.deepEqual(digestRig(large), expectedLarge);
    assert.deepEqual(digestRig(small), expectedSmall);

    const broken: IAutoMovieRig = {
      ...small,
      get id(): string {
        throw new Error("rig-getter-fail");
      },
    };
    assert.throws(() => digestRig(broken), /rig-getter-fail/u);
    assert.deepEqual(digestRig(small), expectedSmall);

    let nested: ReturnType<typeof digestRig> | undefined;
    const reentrant: IAutoMovieRig = {
      ...small,
      get id(): string {
        nested = digestRig(large);
        return "small";
      },
    };
    assert.deepEqual(digestRig(reentrant), expectedSmall);
    assert.deepEqual(nested, expectedLarge);
    assert.deepEqual(digestRig(small), expectedSmall);
  });

  test("computes digest and structure in a single rig pass across multi-link and >8 KiB drawn rigs", (): void => {
    let solidsReads: number = 0;
    const makeLink = (id: string, drawn: number | undefined, vertices: number) => {
      const solids: IAutoMovieRig["links"][number]["solids"] = vertices > 0
        ? [
            {
              kind: "mesh",
              id: `${id}-hull`,
              material: "default",
              transform: {
                position: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
              positions: Float64Array.from({ length: vertices * 3 }, (_, i) => i * 0.25),
              indices: Uint32Array.of(0, 1, 2),
              closed: false,
            },
          ]
        : [];
      return {
        id,
        mass: null,
        get solids() {
          ++solidsReads;
          return solids;
        },
        ...(drawn !== undefined ? { drawn } : {}),
      };
    };

    const withDrawn: IAutoMovieRig = {
      type: "rig",
      id: "multi-drawn",
      links: [
        makeLink("root", 0.02, 512),
        makeLink("mid", undefined, 256),
        makeLink("tip", 0.15, 512),
      ],
      joints: [],
    };
    const withoutDrawn: IAutoMovieRig = {
      type: "rig",
      id: "multi-drawn",
      links: [
        makeLink("root", undefined, 512),
        makeLink("mid", undefined, 256),
        makeLink("tip", undefined, 512),
      ],
      joints: [],
    };

    solidsReads = 0;
    const resDrawn = digestRig(withDrawn);
    // Single-pass encoding must read each link's `solids` exactly once even when producing both digest and structure.
    assert.equal(solidsReads, 3);

    solidsReads = 0;
    const resPlain = digestRig(withoutDrawn);
    assert.equal(solidsReads, 3);

    assert.equal(resPlain.structure, undefined);
    assert.ok(resDrawn.structure !== undefined);
    assert.notEqual(resDrawn.digest, resPlain.digest);
    assert.equal(resDrawn.structure, resPlain.digest);

    // Re-entrant call inside a drawn rig getter keeps both digest and structure isolated.
    let nestedDrawn: ReturnType<typeof digestRig> | undefined;
    const reentrantDrawn: IAutoMovieRig = {
      ...withDrawn,
      get id(): string {
        nestedDrawn = digestRig(makeRig({ id: "inner", drawn: 0.05 }));
        return "multi-drawn";
      },
    };
    assert.deepEqual(digestRig(reentrantDrawn), resDrawn);
    assert.deepEqual(nestedDrawn, digestRig(makeRig({ id: "inner", drawn: 0.05 })));
  });
});
