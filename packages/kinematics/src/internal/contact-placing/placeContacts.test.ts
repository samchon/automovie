import { AutoMovieGeometryMath as M } from "@automovie/geometry";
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
  test.each([16, 32])("disjoint %i held and open contacts skip quadratic held.filter scans", (count): void => {
    // First `count` non-rested held contacts occupy [0,1], [1,2], ..., [count-1, count].
    // Next `count` open rested contacts occupy [count, count+1], ..., [2*count-1, 2*count].
    const relations: relateBodies.IProps["relations"][number][] = [];
    const holds: Record<number, Hold> = {};
    for (let i = 0; i < count; ++i) {
      relations.push({ id: `held-${i}`, a: GROUND_FRAME, b: tip(0), from: i, to: i + 1 });
      holds[i] = HELD_SPOT;
    }
    for (let i = 0; i < count; ++i) {
      relations.push({ id: `open-${i}`, a: GROUND_FRAME, b: tip(1), from: count + i, to: count + i + 1 });
    }
    const props = buildProps(relations, holds, 2 * count);
    // Count total elements scanned by Array.prototype.filter inside placeContacts.
    // The old O(E * H) path scans `count + i` held entries per open row (1.5 * count^2 total).
    // With interval indexing, no per-row held.filter runs so total scanned elements stay O(count).
    const ownFilter = Object.getOwnPropertyDescriptor(Array.prototype, "filter")!;
    const rawFilter = ownFilter.value as (this: unknown[], ...args: unknown[]) => unknown;
    let scannedElements = 0;
    let placedResult: ReturnType<typeof placeContacts>;
    Object.defineProperty(Array.prototype, "filter", {
      ...ownFilter,
      value(this: unknown[], ...args: unknown[]): unknown {
        scannedElements += this.length;
        return Reflect.apply(rawFilter, this, args);
      },
    });
    try {
      placedResult = placeContacts(props);
    } finally {
      Object.defineProperty(Array.prototype, "filter", ownFilter);
    }
    const placed = acceptStaged(placedResult);
    assert.equal(placed.length, count);
    for (const one of placed) {
      assert.equal(one.moved, 0);
      assert.equal(one.by, null);
    }
    // Old quadratic held.filter scans >= 1.5 * count^2 entries (384 at N=16, 1536 at N=32).
    // Indexed lookup eliminates per-row held scans so total filter elements stay strictly O(count).
    assert.ok(
      scannedElements <= 12 * count,
      `expected O(N) <= ${12 * count} Array.filter scanned elements without held.filter, got ${scannedElements}`,
    );

    // Positive control: add one standing held contact spanning [0, 2 * count] at the same spot.
    // Every open row must see it and move 0.1 m aside.
    const positiveRelations = [
      { id: "span-all", a: GROUND_FRAME, b: tip(0), from: 0, to: 2 * count },
      ...relations,
    ];
    const positiveHolds: Record<number, Hold> = { 0: HELD_SPOT };
    for (let i = 0; i < count; ++i) positiveHolds[i + 1] = HELD_SPOT;
    const positive = acceptStaged(placeContacts(buildProps(positiveRelations, positiveHolds, 2 * count)));
    assert.equal(positive.length, count);
    for (const one of positive) {
      assert.ok(Math.abs(one.moved - 0.1) < 1e-9, `expected 0.1 m displacement, got ${one.moved}`);
      assert.deepEqual(one.by, { type: "statement", statement: { path: ["span-all"], passes: [] } });
    }
  });

  test("preserves exact overlap semantics for touching, point-at-instant and point-inside-span contacts", (): void => {
    const relations: relateBodies.IProps["relations"] = [
      // Standing contact on [1, 3]
      { id: "held-span", a: GROUND_FRAME, b: tip(0), from: 1, to: 3 },
      // Standing point contact at [5, 5]
      { id: "held-point", a: GROUND_FRAME, b: tip(0), from: 5, to: 5 },
      // Touching left [0, 1]: disjoint from [1, 3]
      { id: "touch-left", a: GROUND_FRAME, b: tip(1), from: 0, to: 1 },
      // Touching right [3, 4]: disjoint from [1, 3]
      { id: "touch-right", a: GROUND_FRAME, b: tip(1), from: 3, to: 4 },
      // Point inside [1, 3] at [2, 2]: overlaps [1, 3]
      { id: "point-in", a: GROUND_FRAME, b: tip(1), from: 2, to: 2 },
      // Point at boundary [1, 1]: disjoint from [1, 3]
      { id: "point-edge", a: GROUND_FRAME, b: tip(1), from: 1, to: 1 },
      // Same point [5, 5]: overlaps held-point [5, 5]
      { id: "point-same", a: GROUND_FRAME, b: tip(1), from: 5, to: 5 },
      // Open span [4, 6] containing point [5, 5]: overlaps held-point [5, 5]
      { id: "span-around-point", a: GROUND_FRAME, b: tip(2), from: 4, to: 6 },
      // Touching point [5, 6]: disjoint from held-point [5, 5]
      { id: "span-touch-point", a: GROUND_FRAME, b: tip(1), from: 5, to: 6 },
    ];
    const holds: Record<number, Hold> = { 0: HELD_SPOT, 1: HELD_SPOT };
    const placed = acceptStaged(placeContacts(buildProps(relations, holds, 7)));
    const byStmt = new Map(placed.map((p) => [p.statement, p]));
    // Disjoint cases stay unmoved (0 m).
    for (const stmt of [2, 3, 5, 8]) {
      assert.equal(byStmt.get(stmt)!.moved, 0, `statement ${stmt} should not overlap`);
    }
    // Overlapping cases displace by 0.1 m.
    for (const stmt of [4, 6, 7]) {
      assert.ok(
        M.hypot(byStmt.get(stmt)!.values[0]!, byStmt.get(stmt)!.values[2]! - 0.9) >= 0.1 - 1e-9,
        `statement ${stmt} should overlap and displace`,
      );
    }
  });
});
