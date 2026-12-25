import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelReader,
  IAutoMovieModelRelation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { weldDistance } from "../mesh-topology/weldDistance";
import type { IModelInput } from "../model-runtime/IModelInput";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { modelState } from "../model-runtime/modelState";
import { poseModel } from "../model-runtime/poseModel";
import { assembleTestModel } from "../test/model/assembleTestModel";
import type { IRelationMiss } from "./IRelationMiss";
import type { IRelationThing } from "./IRelationThing";
import { checkModelRelations } from "./checkModelRelations";
import { prepareRelationApart } from "./prepareRelationApart";
import { prepareRelationKinematics } from "./prepareRelationKinematics";
import { relationMetres } from "./relationMetres";
import { relationNames } from "./relationNames";
import { relationStates } from "./relationStates";
import { relationThing } from "./relationThing";
import { searchRelationWorst } from "./searchRelationWorst";

type Finding = ModelIssues["errors"][number];
type Layout = Pick<IModelInput, "parts" | "connections"> &
  Partial<Pick<IModelInput, "joints" | "repeats" | "sites">>;

const box = (
  id: string,
  width: number,
  height: number,
  depth: number,
): IAutoMovieModelElement => ({
  id,
  shape: { type: "box", width, height, depth },
});

function buildRecord(layout: Layout): IModelRecord {
  const input: IModelInput = {
    id: "rig",
    family: "box",
    name: "rig",
    stands: false,
    dimensions: {},
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    sites: [],
    joints: [],
    materials: [],
    images: [],
    fragments: [],
    lines: [],
    physics: { mass: 3, material: "wood" },
    ...layout,
  };
  return assembleTestModel(input);
}

function runCheck(
  record: IModelRecord,
  relations: readonly IAutoMovieModelRelation[],
  repeats: IModelInput["repeats"] = [],
): readonly Finding[] {
  const issues: ModelIssues = new ModelIssues();
  checkModelRelations(record, relations, repeats ?? [], issues);
  return issues.errors;
}

/**
 * Reference oracle matching the exact naive Cartesian `relationStates` loop for
 * an `apart` relation between two named parts on small chains.
 */
function naiveApartOracle(
  record: IModelRecord,
  firstName: string,
  secondName: string,
  distance: number,
): { readonly missing: number; readonly reason: string } | null {
  const state = modelState(record);
  const pose = poseModel(record);
  const a: IRelationThing = relationThing(record, firstName);
  const b: IRelationThing = relationThing(record, secondName);
  const reach = (thing: IRelationThing): number => {
    let most: number = 0;
    for (const { points, radius } of thing.bodies)
      for (const { x, y, z } of points)
        most = Math.max(
          most,
          Math.abs(x) + radius,
          Math.abs(y) + radius,
          Math.abs(z) + radius,
        );
    return most;
  };
  const near: number = weldDistance(Math.max(reach(a), reach(b)));
  const measure = prepareRelationApart(a, b, distance);
  let worst:
    | { readonly miss: IRelationMiss; readonly at: IAutoMovieModelReader.IState }
    | undefined;
  for (const at of relationStates(record, a, b)) {
    const miss: IRelationMiss = measure(pose(state(at)));
    if (!worst || miss.missing > worst.miss.missing) worst = { miss, at };
  }
  if (!worst || worst.miss.missing <= near) return null;
  const turned: readonly string[] = Object.entries(worst.at)
    .filter(([, row]) => row.some(Boolean))
    .map(([id, row]) => `${id} at ${row.join(", ")}`);
  const reason: string =
    `${a.name} ${worst.miss.reason} ${b.name} ${turned.length ? `with ${turned.join(" and ")}` : "at rest"}, ` +
    `so ${relationMetres(worst.miss.missing)} is missing.`;
  return { missing: worst.miss.missing, reason };
}

/**
 * Build two parallel multi-link hinged chains (each `links` symmetric `[-angle, +angle]`
 * hinges = `3^(2*links)` theoretical Cartesian states), optionally tilted in 3D so
 * world AABBs overlap while the shared rotated hinge axis keeps them separated.
 */
function parallelHingeChains(
  links: number,
  spacing: number,
  angle: number,
  turn?: { readonly x?: number; readonly y?: number; readonly z?: number },
): Layout {
  const parts: IAutoMovieModelElement[] = [box("base", 0.02, 0.02, 0.02)];
  const connections: IAutoMovieModelConnection[] = [
    { parent: { part: null, ...(turn ? { turn } : {}) }, child: { part: "base" } },
  ];
  const joints: IAutoMovieModelJoint[] = [];
  const segLen: number = 0.2;
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    for (let i: number = 0; i < links; ++i) {
      const partId: string = `bar-${side}-${i}`;
      const jointId: string = `hinge-${side}-${i}`;
      parts.push(box(partId, 0.04, 0.04, segLen));
      if (i === 0) {
        connections.push({
          parent: {
            part: "base",
            offset: { x: sign * (spacing / 2), y: 1.5, z: 0 },
          },
          child: { part: partId, align: { z: "min" } },
        });
      } else {
        connections.push({
          parent: { part: `bar-${side}-${i - 1}`, align: { z: "max" } },
          child: { part: partId, align: { z: "min" } },
        });
      }
      joints.push({
        id: jointId,
        kind: "hinge",
        axis: { x: 1, y: 0, z: 0 },
        at: { part: partId, align: { z: "min" } },
        rides: i === 0 ? null : `hinge-${side}-${i - 1}`,
        travel: angle,
        reverse: angle,
        carries: [partId],
      });
    }
  }
  return { parts, connections, joints };
}

describe("searchRelationWorst and swept-envelope culling", () => {
  it("discharges a 16-hinge separated pair (3^16 = 43,046,721 states) at root without OOM", () => {
    const record: IModelRecord = buildRecord(parallelHingeChains(8, 0.42, 12));
    const a: IRelationThing = relationThing(record, "bar-left-7");
    const b: IRelationThing = relationThing(record, "bar-right-7");
    const kinematics = prepareRelationKinematics(
      record,
      modelState(record),
      poseModel(record),
    );
    const drivers = kinematics.collectDrivers(a, b);
    assert.equal(drivers.length, 16);
    assert.equal(
      drivers.reduce((prod, d) => prod * d.rows.length, 1),
      3 ** 16,
    );

    // Unconditional swept AABB discharges the 43M-state pair in O(links).
    const fastSep: number = kinematics.fullSweptApart(a, b);
    assert.ok(fastSep > 0.35, `expected > 0.35 m separation, got ${fastSep}`);

    let evaluations: number = 0;
    const worst = searchRelationWorst(
      drivers,
      weldDistance(3),
      () => {
        ++evaluations;
        throw new Error("should be discharged before narrow-phase evaluation");
      },
      (assigned, includeInner) => {
        const sep: number = kinematics.apartLowerBound(
          a,
          b,
          drivers,
          assigned,
          includeInner,
        );
        return sep === -Infinity ? Infinity : 0 - sep;
      },
    );
    assert.equal(worst, undefined);
    assert.equal(evaluations, 0);

    // End-to-end checkModelRelations passes both `apart` and `above` on the 16-hinge chain.
    assert.deepEqual(
      runCheck(record, [
        { type: "apart", things: ["bar-left-7"], from: ["bar-right-7"] },
        { type: "above", things: ["bar-left-7"], distance: 0.1 },
      ]),
      [],
    );
  });

  it("discharges a 3D-rotated 16-hinge separated pair via invariant hinge-axis projection", () => {
    // Tilt the assembly so world X, Y and Z AABBs of the two bars overlap while
    // projection along the rotated shared hinge axis stays strictly separated.
    const record: IModelRecord = buildRecord(
      parallelHingeChains(8, 0.42, 12, { y: 37, z: 23 }),
    );
    const a: IRelationThing = relationThing(record, "bar-left-7");
    const b: IRelationThing = relationThing(record, "bar-right-7");
    const kinematics = prepareRelationKinematics(
      record,
      modelState(record),
      poseModel(record),
    );
    const drivers = kinematics.collectDrivers(a, b);
    assert.equal(drivers.length, 16);

    const sep: number = kinematics.apartLowerBound(a, b, drivers, new Map(), true);
    assert.ok(sep > 0.35, `expected > 0.35 m rotated-axis separation, got ${sep}`);

    let evaluations: number = 0;
    const worst = searchRelationWorst(
      drivers,
      weldDistance(3),
      () => {
        ++evaluations;
        throw new Error("should be discharged along the invariant hinge axis");
      },
      (assigned, includeInner) => {
        const bound: number = kinematics.apartLowerBound(
          a,
          b,
          drivers,
          assigned,
          includeInner,
        );
        return bound === -Infinity ? Infinity : 0 - bound;
      },
    );
    assert.equal(worst, undefined);
    assert.equal(evaluations, 0);
    assert.deepEqual(
      runCheck(record, [
        { type: "apart", things: ["bar-left-7"], from: ["bar-right-7"] },
      ]),
      [],
    );
  });

  it("culls all 3,828 pairs of an 88-slider separated bank and catches an exact violating pair", () => {
    const keyBank = (spacing: number): { readonly record: IModelRecord; readonly repeats: NonNullable<IModelInput["repeats"]> } => {
      const repeats: NonNullable<IModelInput["repeats"]> = [
        {
          parts: ["key"],
          joints: [
            {
              id: "press",
              kind: "slider",
              axis: { x: 0, y: -1, z: 0 },
              at: { part: "key", align: { y: "max" } },
              travel: 0.01,
              carries: ["key"],
              rides: null,
            },
          ],
          course: { type: "line", along: "x", align: "center" },
          spacing,
          count: 88,
        },
      ];
      const record: IModelRecord = buildRecord({
        parts: [box("key", 0.02, 0.015, 0.14)],
        connections: [{ parent: { part: null, offset: { y: 0.7 } }, child: { part: "key" } }],
        repeats,
      });
      return { record, repeats };
    };

    // 1. Separated bank (gap = 2 mm >= required 1 mm): all 3,828 pairs discharged by fullSweptApart.
    const clear = keyBank(0.022);
    const kinematics = prepareRelationKinematics(
      clear.record,
      modelState(clear.record),
      poseModel(clear.record),
    );
    const keyCopies = relationNames(clear.repeats, () => true)("key");
    const keyThings: IRelationThing[] = keyCopies.map(({ thing }) =>
      relationThing(clear.record, thing),
    );
    assert.equal(keyThings.length, 88);
    let discharged: number = 0;
    let totalPairs: number = 0;
    for (let i: number = 0; i < keyThings.length; ++i) {
      for (let j: number = i + 1; j < keyThings.length; ++j) {
        ++totalPairs;
        const gap: number = kinematics.fullSweptApart(keyThings[i]!, keyThings[j]!);
        if (gap >= 0.001) ++discharged;
      }
    }
    assert.equal(totalPairs, (88 * 87) / 2);
    assert.equal(discharged, 3828);
    assert.deepEqual(
      runCheck(
        clear.record,
        [{ type: "apart", things: ["key"], from: ["key"], distance: 0.001 }],
        clear.repeats,
      ),
      [],
    );

    // 2. One intruding neighbour violates clearance while the other 87 keys remain separated.
    const crowded = keyBank(0.022);
    const withIntruder: IModelRecord = buildRecord({
      parts: [box("key", 0.02, 0.015, 0.14), box("probe", 0.02, 0.015, 0.14)],
      connections: [
        { parent: { part: null, offset: { y: 0.7 } }, child: { part: "key" } },
        // Key 1 sits at x = -43.5 * 0.022 = -0.957; place probe 20.5 mm away (0.5 mm gap < 1 mm).
        { parent: { part: null, offset: { x: -0.957 - 0.0205, y: 0.7 } }, child: { part: "probe" } },
      ],
      repeats: crowded.repeats,
    });
    const found: readonly Finding[] = runCheck(
      withIntruder,
      [{ type: "apart", things: ["probe"], from: ["key"], distance: 0.001 }],
      crowded.repeats,
    );
    assert.equal(found.length, 1);
    assert.ok(Math.abs(Number(found[0]!.value) - 0.0005) < 1e-9, `${found[0]!.value}`);
    assert.match(found[0]!.reason, /probe/);
  });

  it("matches naive Cartesian relationStates identically on small chains (shared carrier, ends, inner, unbounded, exact first-worst tie)", () => {
    const assertParity = (
      record: IModelRecord,
      first: string,
      second: string,
      distance: number,
    ): void => {
      const expected = naiveApartOracle(record, first, second, distance);
      const actual: readonly Finding[] = runCheck(record, [
        { type: "apart", things: [first], from: [second], distance },
      ]);
      if (expected === null) {
        assert.deepEqual(actual, []);
        return;
      }
      assert.equal(actual.length, 1);
      assert.ok(
        Math.abs(Number(actual[0]!.value) - expected.missing) < 1e-12,
        `expected ${expected.missing}, got ${actual[0]!.value}`,
      );
      assert.equal(actual[0]!.reason, expected.reason);
    };

    // Case A: Shared carrier hinge + 2 independent child hinges with symmetric tie!
    // Both `leftHinge at -45` and `rightHinge at 45` (and their combined collision)
    // are tested in exact lexicographic order.
    const symmetricTie: IModelRecord = buildRecord({
      parts: [
        box("carrier", 0.5, 0.02, 0.05),
        box("armL", 0.2, 0.04, 0.04),
        box("armR", 0.2, 0.04, 0.04),
      ],
      connections: [
        { parent: { part: null }, child: { part: "carrier" } },
        { parent: { part: "carrier", offset: { x: -0.22, y: 0.03 } }, child: { part: "armL", align: { x: "min" } } },
        { parent: { part: "carrier", offset: { x: 0.22, y: 0.03 } }, child: { part: "armR", align: { x: "max" } } },
      ],
      joints: [
        { id: "rootTurn", kind: "hinge", at: { part: null }, travel: 60, reverse: 60, carries: ["carrier"] },
        { id: "hingeL", kind: "hinge", axis: { x: 0, y: 0, z: 1 }, at: { part: "armL", align: { x: "min" } }, rides: "rootTurn", travel: 30, reverse: 30, carries: ["armL"] },
        { id: "hingeR", kind: "hinge", axis: { x: 0, y: 0, z: 1 }, at: { part: "armR", align: { x: "max" } }, rides: "rootTurn", travel: 30, reverse: 30, carries: ["armR"] },
      ],
    });
    assertParity(symmetricTie, "armL", "armR", 0.05);
    assertParity(symmetricTie, "armL", "armR", 0.02);

    // Case B: Exact first-worst tie where two distinct end angles (-150 and +150) give identical
    // maximum missing distance, strictly worse than rest and all interior samples; -150 must win.
    const mirrorTie: IModelRecord = buildRecord({
      parts: [box("leaf", 0.2, 0.4, 0.02), box("post", 0.04, 0.4, 0.04)],
      connections: [
        { parent: { part: null, offset: { x: 0.1 } }, child: { part: "leaf", align: { x: "min" } } },
        { parent: { part: null, offset: { x: -0.25 } }, child: { part: "post" } },
      ],
      joints: [
        { id: "swing", kind: "hinge", at: { part: null }, travel: 150, reverse: 150, carries: ["leaf"] },
      ],
    });
    assertParity(mirrorTie, "leaf", "post", 0.2);
    const tieFound: readonly Finding[] = runCheck(mirrorTie, [
      { type: "apart", things: ["leaf"], from: ["post"], distance: 0.2 },
    ]);
    assert.equal(tieFound.length, 1);
    assert.match(tieFound[0]!.reason, /swing at -150/);

    // Case C: Interior (`inner`) collision on a 180-degree hinge + second child hinge (2 hinges).
    const interiorTwoHinge: IModelRecord = buildRecord({
      parts: [
        box("upper", 0.15, 0.05, 0.02),
        box("fore", 0.15, 0.05, 0.02),
        box("wall", 0.4, 0.2, 0.02),
      ],
      connections: [
        { parent: { part: null }, child: { part: "upper", align: { x: "min" } } },
        { parent: { part: "upper", align: { x: "max" } }, child: { part: "fore", align: { x: "min" } } },
        { parent: { part: null, offset: { z: -0.32 } }, child: { part: "wall" } },
      ],
      joints: [
        { id: "shoulder", kind: "hinge", at: { part: null }, travel: 180, carries: ["upper"] },
        { id: "elbow", kind: "hinge", at: { part: "upper", align: { x: "max" } }, rides: "shoulder", travel: 45, reverse: 45, carries: ["fore"] },
      ],
    });
    assertParity(interiorTwoHinge, "fore", "wall", 0.05);
    assertParity(interiorTwoHinge, "fore", "wall", 0.005);

    // Case D: Unbounded (`endless: true`, `range: null`) full-circle axis colliding at interior angle.
    const endlessRotor: IModelRecord = buildRecord({
      parts: [box("blade", 0.3, 0.04, 0.02), box("stop", 0.06, 0.1, 0.06)],
      connections: [
        { parent: { part: null }, child: { part: "blade", align: { x: "min" } } },
        { parent: { part: null, offset: { z: -0.25 } }, child: { part: "stop" } },
      ],
      joints: [
        { id: "rotor", kind: "hinge", at: { part: null }, endless: true, carries: ["blade"] },
      ],
    });
    assertParity(endlessRotor, "blade", "stop", 0.02);
  });

  it("never suppresses a modelState RangeError from an out-of-range law even when parts are far apart", () => {
    const base: IModelRecord = buildRecord({
      parts: [box("left", 0.05, 0.05, 0.05), box("right", 0.05, 0.05, 0.05)],
      connections: [
        { parent: { part: null, offset: { x: -2 } }, child: { part: "left" } },
        { parent: { part: null, offset: { x: 2 } }, child: { part: "right" } },
      ],
      joints: [
        { id: "lead", kind: "hinge", at: { part: null, offset: { x: -2 } }, travel: 45, carries: ["left"] },
        { id: "follow", kind: "hinge", at: { part: null, offset: { x: 2 } }, travel: 10, carries: ["right"] },
      ],
    });
    // Attach a ratio law that pushes `follow` to 90 deg (> 10 deg stop) when `lead` reaches 45 deg.
    const withOverdrivenLaw: IModelRecord = {
      ...base,
      laws: [{ id: "follow", reversible: false, terms: [{ type: "ratio", id: "lead", ratio: 2 }] }],
    };
    const found: readonly Finding[] = runCheck(withOverdrivenLaw, [
      { type: "apart", things: ["left"], from: ["right"] },
    ]);
    assert.equal(found.length, 1);
    assert.match(found[0]!.reason, /Coordinate outside travel on follow/);
  });
});
