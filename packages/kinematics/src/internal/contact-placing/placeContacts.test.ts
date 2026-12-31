import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagingRelation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { SIX_LEGGED_RIG } from "../test/SIX_LEGGED_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { relateBodies } from "../test/relateBodies";
import { placeContacts } from "./placeContacts";

type Hold = NonNullable<IAutoMovieStagingRelation["hold"]>;

const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const REST: Hold = {
  x: { type: "rested" },
  z: { type: "rested" },
  turnY: { type: "rested" },
  turnX: { type: "open" },
  turnZ: { type: "open" },
};
const HELD_SPOT: Hold = {
  x: { type: "held", value: 0 },
  y: { type: "held", value: 0 },
  z: { type: "held", value: 0.9 },
};
const GROUND_FRAME: IAutoMovieResolvedFrameFixed = {
  type: "fixed",
  body: 1,
  link: 0,
  site: 0,
  transform: STILL,
};
const SOLES: IAutoMovieRig = {
  ...SIX_LEGGED_RIG,
  symmetries: [],
  sites: (SIX_LEGGED_RIG.sites ?? []).map((site) => ({
    ...site,
    surface: {
      type: "patch",
      outline: [
        { x: -0.05, z: -0.1 },
        { x: 0.05, z: -0.1 },
        { x: 0.05, z: 0.1 },
        { x: -0.05, z: 0.1 },
      ],
    },
  })),
  ends: (SIX_LEGGED_RIG.ends ?? []).map((end) => ({
    ...end,
    rest: SIX_LEGGED_RIG.ends![0]!.rest,
  })),
};
const RIG: IAutoMovieResolvedRig = acceptStaged(
  AutoMovieKinematicsRigAdmission.admit({ rig: SOLES }),
);

function tip(end: number): IAutoMovieResolvedFrameFixed {
  return {
    type: "fixed",
    body: 0,
    link: RIG.links.findIndex(({ id }) => id === `lower-${end}`),
    site: end,
    transform: { position: { x: 0, y: 0, z: 0.6 }, rotation: STILL.rotation },
  };
}

function buildProps(
  relations: relateBodies.IProps["relations"],
  holds: Readonly<Record<number, Hold>>,
  end: number,
): AutoMovieKinematicsContactPlacing.IProps {
  const { staging, schedule } = relateBodies({
    bodies: [{ rig: SOLES }, { rig: GROUND_RIG, fixed: true }],
    relations,
    end,
  });
  const coords = staging.bodies[0]!.rig.coordinates.length;
  const rootPiece: IAutoMovieResolvedPieces = {
    body: 0,
    interval: { start: 0, end },
    holder: -1,
    coordinates: Array.from({ length: coords }, () => null),
    still: new Float64Array(coords),
    place: {
      kind: "place",
      width: 3,
      times: Float64Array.of(0, end),
      coefficients: Float64Array.of(0, 0, 0, 0, 0.4, 0, 0, 0, 0, 0, 0, 0),
    },
    attitude: {
      kind: "attitude",
      width: 4,
      times: Float64Array.of(0, end),
      coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0),
    },
  };
  return {
    schedule,
    staging: {
      ...staging,
      bodies: staging.bodies.map((body, index) => ({
        ...body,
        start: index === 1
          ? {
              in: { type: "fixed", body: -1, link: -1, site: -1, transform: STILL },
              place: STILL,
              velocity: null,
              values: new Float64Array(0),
              rates: new Float64Array(0),
            }
          : null,
      })),
      statements: staging.statements.map((one, index) => ({
        ...one,
        statement: { ...one.statement, hold: holds[index] ?? REST } as typeof one.statement,
      })),
    },
    pieces: [rootPiece],
  };
}

describe("Contact placement overlap indexing and work bounds", (): void => {
  test.each([16, 32])("disjoint %i separated held and open rows execute N distinct queries without global mutation", (count): void => {
    // Separate every span by a 1-second gap so joinRows cannot coalesce consecutive open spans.
    // Held rows occupy [2i, 2i+1]; open rows occupy [2*count + 2i, 2*count + 2i + 1].
    const relations: relateBodies.IProps["relations"][number][] = [];
    const holds: Record<number, Hold> = {};
    for (let i = 0; i < count; ++i) {
      relations.push({ id: `held-${i}`, a: GROUND_FRAME, b: tip(0), from: 2 * i, to: 2 * i + 1 });
      holds[i] = HELD_SPOT;
    }
    for (let i = 0; i < count; ++i) {
      relations.push({ id: `open-${i}`, a: GROUND_FRAME, b: tip(1), from: 2 * count + 2 * i, to: 2 * count + 2 * i + 1 });
    }
    const base = buildProps(relations, holds, 4 * count);
    const heldReads = new Int32Array(count);
    const openReads = new Int32Array(count);
    const wrappedStatements = base.staging.statements.map((entry, idx) => {
      const rawFrames = entry.frames;
      return {
        ...entry,
        get frames() {
          if (idx < count) ++heldReads[idx]!;
          else ++openReads[idx - count]!;
          return rawFrames;
        },
      };
    });
    const placed = acceptStaged(placeContacts({
      ...base,
      staging: { ...base.staging, statements: wrappedStatements },
    }));
    assert.equal(placed.length, count);
    // Distinct placement instants prove joinRows produced `count` separate rows (not 1 coalesced row).
    assert.equal(new Set(placed.map((p) => p.at)).size, count);
    for (let i = 0; i < count; ++i) {
      assert.equal(placed[i]!.moved, 0);
      assert.equal(placed[i]!.by, null);
      // Disjoint held statements are never inspected by listTaken during open settlement.
      assert.equal(heldReads[i], 0, `held statement ${i} frames must not be read by disjoint open queries`);
      assert.ok(openReads[i]! > 0, `open statement ${i} must actually be solved`);
    }

    // Positive control: adding one standing held contact spanning [0, 4 * count] causes every
    // separated open row to inspect it and displace 0.1 m aside.
    const posRelations = [
      { id: "span-all", a: GROUND_FRAME, b: tip(0), from: 0, to: 4 * count },
      ...relations,
    ];
    const posHolds: Record<number, Hold> = { 0: HELD_SPOT };
    for (let i = 0; i < count; ++i) posHolds[i + 1] = HELD_SPOT;
    const posBase = buildProps(posRelations, posHolds, 4 * count);
    let spanReads = 0;
    const posStatements = posBase.staging.statements.map((entry, idx) => {
      if (idx !== 0) return entry;
      const rawFrames = entry.frames;
      return { ...entry, get frames() { ++spanReads; return rawFrames; } };
    });
    const positive = acceptStaged(placeContacts({
      ...posBase,
      staging: { ...posBase.staging, statements: posStatements },
    }));
    assert.equal(positive.length, count);
    assert.equal(spanReads, count, `spanning held contact must be inspected once per open row (${count})`);
    for (const one of positive) {
      assert.ok(Math.abs(one.moved - 0.1) < 1e-9, `expected 0.1 m displacement, got ${one.moved}`);
      assert.deepEqual(one.by, { type: "statement", statement: { path: ["span-all"], passes: [] } });
    }
  });

  test.each([16, 32])("joinRows buckets %i mutually incompatible tips ending and starting at the same second", (count): void => {
    // N incompatible tips (distinct transforms) end at t=1 and N different tips start at t=1.
    // Hold y=0.5 (above ground) so readStanding returns null and listTaken adds zero overlap noise,
    // isolating joinRows goesOn frame comparisons (O(N) bucketed vs O(N^2) unbucketed).
    const aboveGround: Hold = { ...REST, y: { type: "held", value: 0.5 } };
    const relations: relateBodies.IProps["relations"][number][] = [];
    const holds: Record<number, Hold> = {};
    for (let i = 0; i < count; ++i) {
      const beforeTip: IAutoMovieResolvedFrameFixed = {
        ...tip(0),
        transform: { position: { x: 0.01 * i, y: 0, z: 0.6 }, rotation: STILL.rotation },
      };
      relations.push({ id: `end-${i}`, a: GROUND_FRAME, b: beforeTip, from: 0, to: 1 });
      holds[i] = aboveGround;
    }
    for (let i = 0; i < count; ++i) {
      const afterTip: IAutoMovieResolvedFrameFixed = {
        ...tip(1),
        transform: { position: { x: 0.01 * (count + i), y: 0, z: 0.6 }, rotation: STILL.rotation },
      };
      relations.push({ id: `start-${i}`, a: GROUND_FRAME, b: afterTip, from: 1, to: 2 });
      holds[count + i] = aboveGround;
    }
    const base = buildProps(relations, holds, 2);
    let frameReads = 0;
    const wrapped = base.staging.statements.map((entry) => {
      const rawFrames = entry.frames;
      return { ...entry, get frames() { ++frameReads; return rawFrames; } };
    });
    const placed = acceptStaged(placeContacts({
      ...base,
      staging: { ...base.staging, statements: wrapped },
    }));
    assert.equal(placed.length, 2 * count);
    // Unbucketed goesOn reads frames >= 2 * count * count times inside joinRows alone (512 at N=16, 2048 at N=32).
    // Bucketed joinRows stays strictly linear in count.
    assert.ok(
      frameReads <= 12 * count,
      `expected linear frame reads <= ${12 * count} with bucketed joinRows, got ${frameReads}`,
    );
  });

  test("dynamically indexes settled open rows and respects statement priority order on reversal", (): void => {
    const forward = buildProps([
      { id: "first-open", a: GROUND_FRAME, b: tip(0), from: 1, to: 3 },
      { id: "second-open", a: GROUND_FRAME, b: tip(1), from: 2, to: 4 },
    ], {}, 5);
    const fPlaced = acceptStaged(placeContacts(forward));
    assert.equal(fPlaced[0]!.moved, 0);
    assert.equal(fPlaced[0]!.by, null);
    assert.ok(Math.abs(fPlaced[1]!.moved - 0.1) < 1e-9);
    assert.deepEqual(fPlaced[1]!.by, { type: "statement", statement: { path: ["first-open"], passes: [] } });

    const reversed = buildProps([
      { id: "second-open", a: GROUND_FRAME, b: tip(1), from: 2, to: 4 },
      { id: "first-open", a: GROUND_FRAME, b: tip(0), from: 1, to: 3 },
    ], {}, 5);
    const rPlaced = acceptStaged(placeContacts(reversed));
    assert.equal(rPlaced[0]!.moved, 0);
    assert.equal(rPlaced[0]!.by, null);
    assert.ok(Math.abs(rPlaced[1]!.moved - 0.1) < 1e-9);
    assert.deepEqual(rPlaced[1]!.by, { type: "statement", statement: { path: ["second-open"], passes: [] } });
  });

  test("preserves exact overlap semantics for isolated touching, point-at-instant and point-inside-span contacts", (): void => {
    // Use distinct reachable tip frames / non-adjacent pairs so joinRows never coalesces a point onto a span.
    const tip1Alt: IAutoMovieResolvedFrameFixed = {
      ...tip(1),
      transform: { position: { x: 0, y: 0, z: 0.59 }, rotation: STILL.rotation },
    };
    const relations: relateBodies.IProps["relations"] = [
      { id: "held-span", a: GROUND_FRAME, b: tip(0), from: 1, to: 3 },
      { id: "held-point", a: GROUND_FRAME, b: tip(0), from: 5, to: 5 },
      { id: "touch-left", a: GROUND_FRAME, b: tip(1), from: 0, to: 1 },
      { id: "touch-right", a: GROUND_FRAME, b: tip(1), from: 3, to: 4 },
      { id: "point-in", a: GROUND_FRAME, b: tip(1), from: 2, to: 2 },
      { id: "point-edge", a: GROUND_FRAME, b: tip1Alt, from: 1, to: 1 },
      { id: "point-same", a: GROUND_FRAME, b: tip1Alt, from: 5, to: 5 },
      { id: "span-around-point", a: GROUND_FRAME, b: tip(1), from: 4.5, to: 6 },
      { id: "span-touch-point", a: GROUND_FRAME, b: tip1Alt, from: 5, to: 6 },
    ];
    const holds: Record<number, Hold> = { 0: HELD_SPOT, 1: HELD_SPOT };
    const placed = acceptStaged(placeContacts(buildProps(relations, holds, 7)));
    const byStmt = new Map(placed.map((p) => [p.statement, p]));
    for (const stmt of [2, 3, 5, 8]) {
      assert.equal(byStmt.get(stmt)!.moved, 0, `statement ${stmt} should not overlap`);
      assert.equal(byStmt.get(stmt)!.by, null, `statement ${stmt} should have no opponent`);
    }
    for (const stmt of [4, 6, 7]) {
      assert.ok(
        AutoMovieGeometryMath.hypot(byStmt.get(stmt)!.values[0]!, byStmt.get(stmt)!.values[2]! - 0.9) >= 0.1 - 1e-9,
        `statement ${stmt} should overlap and displace`,
      );
      assert.ok(byStmt.get(stmt)!.by !== null, `statement ${stmt} should name the obstructing held contact`);
    }
  });
});
