import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsMotionDemand } from "../../services/AutoMovieKinematicsMotionDemand";
import { acceptStaged } from "../test/acceptStaged";
import { drawRig } from "../test/drawRig";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { stageBases } from "../test/stageBases";
import { layBases } from "./layBases";

const STILL_ROT = { x: 0, y: 0, z: 0, w: 1 };
const PLACE_0 = { position: { x: 0, y: 0, z: 0 }, rotation: STILL_ROT };
const PLACE_1 = { position: { x: 1, y: 0, z: 0 }, rotation: STILL_ROT };

function demandFor(bodies: readonly number[]): AutoMovieKinematicsMotionDemand.IDemand {
  return {
    unknowns: bodies.map((body) => ({
      unknown: { body, root: true, coordinates: new Int32Array(0) },
      from: 0,
      to: 1,
    })),
    statements: new Int32Array(0),
    unread: new Int32Array(0),
  };
}

describe("Demand-filtered base laying", (): void => {
  test.each([8, 16])("lays only the demanded root among %i independent moving bodies", (count): void => {
    const rig = drawRig([-1]);
    const declared = stageBases(
      Array.from({ length: count }, (_, i) => ({ ...rig, id: `body-${i}` })),
      Array.from({ length: count }, () => []),
      Array.from({ length: count }, (_, i) => ({
        body: i,
        from: 0,
        to: 1,
        keys: [],
        pace: { type: "keyed" as const },
        root: [[0, PLACE_0], [1, { position: { x: i + 1, y: 0, z: 0 }, rotation: STILL_ROT }]],
      })),
      1,
    );
    const full = acceptStaged(layBases({ ...declared, carried: [] }));
    const filtered = acceptStaged(
      layBases({ ...declared, carried: [], demand: demandFor([0]) } as Parameters<typeof layBases>[0]),
    );
    assert.equal(filtered.length, count);
    // Exact parity for the demanded body.
    assert.deepEqual(filtered[0], full[0]);
    assert.ok(filtered[0]!.place !== null);
    assert.equal(evaluateStagedCurve(filtered[0]!.place, 1)[0], 1);
    // Independent unread bodies must skip root curve construction completely.
    const laidCount = filtered.filter((piece) => piece.place !== null).length;
    assert.equal(laidCount, 1, `expected only 1 laid root among ${count}, got ${laidCount}`);

    // Positive control: demanding two bodies lays exactly those two.
    const pair = acceptStaged(
      layBases({ ...declared, carried: [], demand: demandFor([0, count - 1]) } as Parameters<typeof layBases>[0]),
    );
    assert.equal(pair.filter((piece) => piece.place !== null).length, 2);
    assert.deepEqual(pair[0], full[0]);
    assert.deepEqual(pair[count - 1], full[count - 1]);
  });

  test("transitively lays upstream frame dependencies of a demanded body and skips unrelated siblings", (): void => {
    const rig = drawRig([-1]);
    // Body 0 moves in body 1's frame; bodies 2..5 are independent bystanders.
    const bases: readonly stageBases.IPlainBase[] = [
      {
        body: 0,
        from: 0,
        to: 1,
        keys: [],
        pace: { type: "keyed" },
        root: [[0, PLACE_0], [1, PLACE_1]],
        in: { type: "fixed", body: 1, link: 0, site: -1, transform: PLACE_0 },
      },
      ...Array.from({ length: 5 }, (_, k): stageBases.IPlainBase => ({
        body: k + 1,
        from: 0,
        to: 1,
        keys: [],
        pace: { type: "keyed" },
        root: [[0, PLACE_0], [1, { position: { x: 2, y: 0, z: 0 }, rotation: STILL_ROT }]],
      })),
    ];
    const declared = stageBases(
      Array.from({ length: 6 }, (_, i) => ({ ...rig, id: `b-${i}` })),
      Array.from({ length: 6 }, () => []),
      bases,
      1,
    );
    const full = acceptStaged(layBases({ ...declared, carried: [] }));
    const filtered = acceptStaged(
      layBases({ ...declared, carried: [], demand: demandFor([0]) }),
    );
    // Both body 0 and its upstream frame owner body 1 are laid; bystanders 2..5 are skipped.
    assert.equal(filtered.filter((piece) => piece.place !== null).length, 2);
    assert.deepEqual(filtered[0], full[0]);
    assert.deepEqual(filtered[1], full[1]);
    assert.equal(evaluateStagedCurve(filtered[0]!.place!, 1)[0], 3);
    for (let b = 2; b < 6; ++b) assert.equal(filtered[b]!.place, null);
  });
});
