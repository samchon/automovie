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

function demandFor(
  entries: readonly (number | { readonly body: number; readonly root: boolean; readonly coordinates: readonly number[] })[],
): AutoMovieKinematicsMotionDemand.IDemand {
  return {
    unknowns: entries.map((entry) =>
      typeof entry === "number"
        ? { unknown: { body: entry, root: true, coordinates: new Int32Array(0) }, from: 0, to: 1 }
        : { unknown: { body: entry.body, root: entry.root, coordinates: Int32Array.from(entry.coordinates) }, from: 0, to: 1 }),
    statements: new Int32Array(0),
    unread: new Int32Array(0),
  };
}

/** Instrument every base statement's `root` and `keys` getters locally without mutating globals. */
function observeBaseReads(
  staging: ReturnType<typeof stageBases>["staging"],
): {
  readonly staging: ReturnType<typeof stageBases>["staging"];
  readonly rootReads: Map<number, number>;
  readonly keyReads: Map<number, number>;
} {
  const rootReads = new Map<number, number>();
  const keyReads = new Map<number, number>();
  const statements = staging.statements.map((entry) => {
    const stmt = entry.statement;
    if (stmt.type !== "base") return entry;
    const body = entry.bodies[0]!;
    const rawRoot = stmt.root;
    const rawKeys = stmt.keys;
    const wrapped = {
      ...stmt,
      get root() {
        rootReads.set(body, (rootReads.get(body) ?? 0) + 1);
        return rawRoot;
      },
      get keys() {
        keyReads.set(body, (keyReads.get(body) ?? 0) + 1);
        return rawKeys;
      },
    };
    return { ...entry, statement: wrapped };
  });
  return { staging: { ...staging, statements }, rootReads, keyReads };
}

describe("Demand-filtered base laying", (): void => {
  test.each([8, 16])("skips root, key and rig work for unread bodies among %i independent moving bodies", (count): void => {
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
    const singleObs = observeBaseReads(declared.staging);
    const rigReads = new Int32Array(count);
    const observedBodies = singleObs.staging.bodies.map((entry, idx) => {
      const rawRig = entry.rig;
      return {
        ...entry,
        get rig() {
          ++rigReads[idx]!;
          return rawRig;
        },
      };
    });
    const filtered = acceptStaged(
      layBases({
        ...declared,
        staging: { ...singleObs.staging, bodies: observedBodies },
        carried: [],
        demand: demandFor([0]),
      }),
    );
    assert.equal(filtered.length, count);
    // Exact parity for the demanded body.
    assert.deepEqual(filtered[0], full[0]);
    assert.ok(filtered[0]!.place !== null);
    assert.equal(evaluateStagedCurve(filtered[0]!.place, 1)[0], 1);
    // Solving and discarding would still read root/keys/rig on skipped bodies; require 0 reads on 1..count-1.
    assert.ok((singleObs.rootReads.get(0) ?? 0) > 0);
    assert.ok(rigReads[0]! > 0);
    for (let b = 1; b < count; ++b) {
      assert.equal(singleObs.rootReads.get(b) ?? 0, 0, `body ${b} root must not be read`);
      assert.equal(singleObs.keyReads.get(b) ?? 0, 0, `body ${b} keys must not be read`);
      assert.equal(rigReads[b], 0, `skipped body ${b} rig must not be read during placeholder construction`);
      assert.equal(filtered[b]!.place, null);
    }
    // Reading coordinates/still on demand still yields exact placeholder values.
    assert.deepEqual(filtered[1]!.coordinates, full[1]!.coordinates.map(() => null));
    assert.deepEqual(filtered[1]!.still, full[1]!.still);

    // Positive control: demanding two bodies reads and lays exactly those two.
    const pairObs = observeBaseReads(declared.staging);
    const pair = acceptStaged(
      layBases({ ...declared, staging: pairObs.staging, carried: [], demand: demandFor([0, count - 1]) }),
    );
    assert.equal(pair.filter((piece) => piece.place !== null).length, 2);
    assert.deepEqual(pair[0], full[0]);
    assert.deepEqual(pair[count - 1], full[count - 1]);
    assert.ok((pairObs.rootReads.get(0) ?? 0) > 0);
    assert.ok((pairObs.rootReads.get(count - 1) ?? 0) > 0);
    for (let b = 1; b < count - 1; ++b)
      assert.equal(pairObs.rootReads.get(b) ?? 0, 0, `bystander ${b} root must not be read`);
  });

  test("coordinate-only demand lays requested coordinate without reading or laying root", (): void => {
    const rig = drawRig([-1, 0]);
    const coord = rig.joints![0]!.id;
    const declared = stageBases(
      [rig, { ...rig, id: "bystander" }],
      [[], []],
      [
        {
          body: 0,
          from: 0,
          to: 1,
          keys: [[0, [{ of: coord, value: 0 }]], [1, [{ of: coord, value: 30 }]]],
          pace: { type: "keyed" },
          root: [[0, PLACE_0], [1, PLACE_1]],
        },
        {
          body: 1,
          from: 0,
          to: 1,
          keys: [[0, [{ of: coord, value: 0 }]], [1, [{ of: coord, value: 45 }]]],
          pace: { type: "keyed" },
          root: [[0, PLACE_0], [1, PLACE_1]],
        },
      ],
      1,
    );
    const full = acceptStaged(layBases({ ...declared, carried: [] }));
    const obs = observeBaseReads(declared.staging);
    const onlyCoord = acceptStaged(
      layBases({
        ...declared,
        staging: obs.staging,
        carried: [],
        demand: demandFor([{ body: 0, root: false, coordinates: [0] }]),
      }),
    );
    // Root on body 0 must not be read or laid; coordinate 0 must match full laying bit-for-bit.
    assert.equal(obs.rootReads.get(0) ?? 0, 0, "coordinate-only demand must not read statement.root");
    assert.equal(onlyCoord[0]!.place, null);
    assert.equal(onlyCoord[0]!.attitude, null);
    assert.deepEqual(onlyCoord[0]!.coordinates[0], full[0]!.coordinates[0]);
    assert.equal(obs.rootReads.get(1) ?? 0, 0);
    assert.equal(obs.keyReads.get(1) ?? 0, 0);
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
    const obs = observeBaseReads(declared.staging);
    const filtered = acceptStaged(
      layBases({ ...declared, staging: obs.staging, carried: [], demand: demandFor([0]) }),
    );
    // Both body 0 and its upstream frame owner body 1 are laid; bystanders 2..5 are skipped with 0 reads.
    assert.equal(filtered.filter((piece) => piece.place !== null).length, 2);
    assert.deepEqual(filtered[0], full[0]);
    assert.deepEqual(filtered[1], full[1]);
    assert.equal(evaluateStagedCurve(filtered[0]!.place!, 1)[0], 3);
    for (let b = 2; b < 6; ++b) {
      assert.equal(filtered[b]!.place, null);
      assert.equal(obs.rootReads.get(b) ?? 0, 0);
    }
  });
});
