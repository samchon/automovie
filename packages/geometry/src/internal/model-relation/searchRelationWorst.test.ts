import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelReader,
  IAutoMovieModelRelation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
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
import { prepareRelationThings } from "./prepareRelationThings";
import { relationMetres } from "./relationMetres";
import { relationNames } from "./relationNames";
import { relationStates } from "./relationStates";
import { searchRelationWorst } from "./searchRelationWorst";

type Finding = ModelIssues["errors"][number];
type Layout = Pick<IModelInput, "parts" | "connections"> &
  Partial<Pick<IModelInput, "joints" | "repeats" | "sites">>;

const relationThing = (record: IModelRecord, thing: IAutoMovieModelRelation.Thing): IRelationThing =>
  prepareRelationThings(record)(thing);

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

/** Compare what the check finds for two parts with the full enumeration, and tell whether it refuses them. */
function assertParity(
  record: IModelRecord,
  first: string,
  second: string,
  distance: number,
): boolean {
  const expected = naiveApartOracle(record, first, second, distance);
  const actual: readonly Finding[] = runCheck(record, [
    { type: "apart", things: [first], from: [second], distance },
  ]);
  if (expected === null) {
    assert.deepEqual(actual, []);
    return false;
  }
  assert.equal(actual.length, 1);
  assert.ok(
    Math.abs(Number(actual[0]!.value) - expected.missing) < 1e-12,
    `expected ${expected.missing}, got ${actual[0]!.value}`,
  );
  assert.equal(actual[0]!.reason, expected.reason);
  return true;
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
      drivers.reduce(
        (prod, d) => prod * d.axisEnds.reduce((acc, ends) => acc * ends.length, 1),
        1,
      ),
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

  it("matches the full enumeration however the laws between the drivers and the solids are connected", () => {
    // An arm of 0.3 m whose shoulder and elbow follow other joints, before a wall whose face stands at 0.31 m.
    const wheels: readonly (readonly [string, number, number])[] = [
      ["turn", 45, 0], ["drive", 45, 45], ["mid", 45, 45], ["aside", 45, 45], ["lone", 45, 0], ["idle", 90, 0],
    ];
    const base: IModelRecord = buildRecord({
      parts: [
        box("upper", 0.15, 0.05, 0.02),
        box("fore", 0.15, 0.05, 0.02),
        box("wall", 0.4, 0.2, 0.02),
        ...wheels.map(([id]) => box(`${id}Wheel`, 0.02, 0.02, 0.02)),
      ],
      connections: [
        { parent: { part: null }, child: { part: "upper", align: { x: "min" } } },
        { parent: { part: "upper", align: { x: "max" } }, child: { part: "fore", align: { x: "min" } } },
        { parent: { part: null, offset: { z: -0.32 } }, child: { part: "wall" } },
        ...wheels.map(([id], index): IAutoMovieModelConnection =>
          ({ parent: { part: null, offset: { y: 5 + index } }, child: { part: `${id}Wheel` } })),
      ],
      joints: [
        { id: "shoulder", kind: "hinge", at: { part: null }, travel: 180, reverse: 180, carries: ["upper"] },
        { id: "elbow", kind: "hinge", at: { part: "upper", align: { x: "max" } }, rides: "shoulder", travel: 45, reverse: 45, carries: ["fore"] },
        ...wheels.map(([id, travel, reverse]): IAutoMovieModelJoint =>
          ({ id, kind: "hinge", at: { part: `${id}Wheel` }, rides: null, travel, ...(reverse ? { reverse } : {}), carries: [`${id}Wheel`] })),
      ],
    });
    const ratio = (id: string, value: number, times?: string): IJointLaw.ITerm =>
      ({ type: "ratio", id, ratio: value, ...(times === undefined ? {} : { times }) });
    const law = (id: string, ...terms: readonly IJointLaw.ITerm[]): IJointLaw => ({ id, reversible: false, terms });
    const shoulder: IJointLaw = law("shoulder", ratio("turn", 2));
    // The drive reaches the elbow by two ways.
    const elbow: IJointLaw = law("elbow", ratio("mid", 0.5), ratio("drive", 0.5));
    const others: readonly IJointLaw[] = [
      law("mid", ratio("drive", 1)),
      law("aside", ratio("drive", -1)),
      // No driver of the arm reaches this table.
      law("idle", { type: "table", id: "lone", table: [{ leader: 0, follower: 0 }, { leader: 45, follower: 90 }] }),
    ];
    const graphs: readonly (readonly IJointLaw[])[] = [
      [shoulder, elbow, ...others],
      // The joint beside the arm now turns the shoulder too.
      [law("shoulder", ratio("turn", 2), ratio("aside", 1)), elbow, ...others],
      // The elbow is free.
      [shoulder, ...others],
      // A table and a product between the drivers and the arm.
      [shoulder, law("elbow", { type: "table", id: "mid", table: [{ leader: -45, follower: -45 }, { leader: 0, follower: 0 }, { leader: 45, follower: 30 }] }), ...others],
      [shoulder, law("elbow", ratio("mid", 1 / 64, "turn")), ...others],
    ];
    for (const graph of graphs)
      for (const laws of [graph, [...graph].reverse()]) {
        const record: IModelRecord = { ...base, laws };
        // The arm reaches 0.3 m straight toward the wall, and its corners 0.3002 m at most.
        assert.equal(assertParity(record, "fore", "wall", 0.05), true);
        assert.equal(assertParity(record, "fore", "wall", 0.005), false);
      }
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

  it("declines certification when a large slider pivot (Y=2^54) swamps poseModel rounding", () => {
    const pivotY: number = 2 ** 54;
    const base: IModelRecord = buildRecord({
      parts: [
        { id: "moving", shape: { type: "sphere", radius: 0.125 } },
        { id: "fixed", shape: { type: "sphere", radius: 0.125 } },
      ],
      connections: [
        { parent: { part: null, offset: { y: 3.5 } }, child: { part: "moving" } },
        { parent: { part: null, offset: { y: -0.5 } }, child: { part: "fixed" } },
      ],
      joints: [
        {
          id: "slide",
          kind: "slider",
          axis: { x: 0, y: 1, z: 0 },
          at: { part: null, offset: { y: 0 } },
          reverse: 3,
          carries: ["moving"],
        },
      ],
    });
    // Place the slider frame origin at Y = 2^54 (matching `poseModel`'s `((2^54 - 3) - 2^54) = -4`).
    const hugePivotRecord: IModelRecord = {
      ...base,
      joints: base.joints.map((joint) =>
        joint.id === "slide"
          ? {
              ...joint,
              rest: {
                ...joint.rest,
                translation: { x: 0, y: pivotY, z: 0 },
              },
            }
          : joint,
      ),
    };
    const moving: IRelationThing = relationThing(hugePivotRecord, "moving");
    const fixed: IRelationThing = relationThing(hugePivotRecord, "fixed");
    const kinematics = prepareRelationKinematics(
      hugePivotRecord,
      modelState(hugePivotRecord),
      poseModel(hugePivotRecord),
    );
    const drivers = kinematics.collectDrivers(moving, fixed);

    // Both apart bounds must decline certification; above lower bound must enclose actual -0.625.
    assert.equal(kinematics.fullSweptApart(moving, fixed), -Infinity);
    assert.equal(
      kinematics.apartLowerBound(moving, fixed, drivers, new Map(), true),
      -Infinity,
    );
    assert.equal(
      kinematics.apartLowerBound(
        moving,
        fixed,
        drivers,
        new Map([["slide", [-3]]]),
        false,
      ),
      -Infinity,
    );
    const aboveBound: number = kinematics.aboveLowerBound(
      moving,
      drivers,
      new Map(),
      true,
    );
    assert.ok(aboveBound <= -0.625, `expected above bound <= -0.625, got ${aboveBound}`);

    const apartActual = runCheck(hugePivotRecord, [
      { type: "apart", things: ["moving"], from: ["fixed"] },
    ]);
    const apartExplicit = runCheck(hugePivotRecord, [
      {
        type: "apart",
        things: ["moving"],
        from: ["fixed"],
        poses: [[], [{ joint: "slide", at: [-3] }]],
      },
    ]);
    assert.equal(apartActual.length, 1);
    assert.equal(apartActual[0]!.reason, apartExplicit[0]!.reason);

    const aboveActual = runCheck(hugePivotRecord, [
      { type: "above", things: ["moving"] },
    ]);
    const aboveExplicit = runCheck(hugePivotRecord, [
      {
        type: "above",
        things: ["moving"],
        poses: [[], [{ joint: "slide", at: [-3] }]],
      },
    ]);
    assert.equal(aboveActual.length, 1);
    assert.equal(aboveActual[0]!.reason, aboveExplicit[0]!.reason);
  });

  it("accounts for nonzero rest of inactive table followers in canPrune and rejects overflowing inner ranges", () => {
    const base: IModelRecord = buildRecord({
      parts: [
        box("partA", 0.05, 0.05, 0.05),
        box("partB", 0.05, 0.05, 0.05),
        box("partT", 0.05, 0.05, 0.05),
        box("partF", 0.05, 0.05, 0.05),
      ],
      connections: [
        { parent: { part: null, offset: { x: -5, y: 10 } }, child: { part: "partA" } },
        { parent: { part: null, offset: { x: 5, y: 10 } }, child: { part: "partB" } },
        { parent: { part: null, offset: { x: 10, y: 10 } }, child: { part: "partT" } },
        { parent: { part: null, offset: { x: 15, y: 10 } }, child: { part: "partF" } },
      ],
      joints: [
        { id: "A", kind: "hinge", at: { part: null, offset: { x: -5, y: 10 } }, travel: 2, reverse: 2, carries: ["partA"] },
        { id: "B", kind: "hinge", at: { part: null, offset: { x: 5, y: 10 } }, travel: 1, reverse: 1, carries: ["partB"] },
        { id: "T", kind: "hinge", at: { part: null, offset: { x: 10, y: 10 } }, travel: 10, reverse: 10, carries: ["partT"] },
        { id: "F", kind: "hinge", at: { part: null, offset: { x: 15, y: 10 } }, travel: 9, reverse: 9, carries: ["partF"] },
      ],
    });
    // Inactive table T(B) rests at 8 (midpoint of (-1,7)..(1,9)), so F = A + T hits 10 > 9 at A = +2.
    const withTable: IModelRecord = {
      ...base,
      laws: [
        {
          id: "T",
          reversible: false,
          terms: [
            {
              type: "table",
              id: "B",
              table: [
                { leader: -1, follower: 7 },
                { leader: 1, follower: 9 },
              ],
            },
          ],
        },
        {
          id: "F",
          reversible: false,
          terms: [
            { type: "ratio", id: "A", ratio: 1 },
            { type: "ratio", id: "T", ratio: 1 },
          ],
        },
      ],
    };
    const kinematics = prepareRelationKinematics(
      withTable,
      modelState(withTable),
      poseModel(withTable),
    );
    const partA = relationThing(withTable, "partA");
    const drivers = kinematics.collectDrivers(partA, null);
    assert.equal(kinematics.canPrune(drivers), false);
    const aboveFound = runCheck(withTable, [{ type: "above", things: ["partA"] }]);
    assert.equal(aboveFound.length, 1);
    assert.match(aboveFound[0]!.reason, /Coordinate outside travel on F/);

    // Opposite finite extremes overflow `(most - least) * part` in generated inner rows -> canPrune must be false.
    const overflowRecord: IModelRecord = {
      ...base,
      joints: base.joints.map((j) =>
        j.id === "A"
          ? {
              ...j,
              axes: [{ ...j.axes[0]!, range: [-1e308, 1e308] as const }],
            }
          : j,
      ),
    };
    const overflowKin = prepareRelationKinematics(
      overflowRecord,
      modelState(overflowRecord),
      poseModel(overflowRecord),
    );
    const overflowDrivers = overflowKin.collectDrivers(
      relationThing(overflowRecord, "partA"),
      null,
    );
    assert.equal(overflowKin.canPrune(overflowDrivers), false);
  });

  it("deduplicates leaders per joint on a Fibonacci law DAG in DFS first-seen order", () => {
    const count: number = 24;
    const parts: IAutoMovieModelElement[] = [box("base", 0.1, 0.1, 0.1)];
    const connections: IAutoMovieModelConnection[] = [
      { parent: { part: null }, child: { part: "base" } },
    ];
    const joints: IAutoMovieModelJoint[] = [];
    for (let i: number = 0; i < count; ++i) {
      const partId: string = `p${i}`;
      parts.push(box(partId, 0.05, 0.05, 0.05));
      connections.push({
        parent: { part: null, offset: { x: i * 0.2 } },
        child: { part: partId },
      });
      joints.push({
        id: `J${i}`,
        kind: "hinge",
        at: { part: null, offset: { x: i * 0.2 } },
        travel: 10,
        reverse: 10,
        carries: [partId],
      });
    }
    const base: IModelRecord = buildRecord({ parts, connections, joints });
    const laws: NonNullable<IModelRecord["laws"]>[number][] = [];
    for (let i: number = 2; i < count; ++i) {
      laws.push({
        id: `J${i}`,
        reversible: false,
        terms: [
          { type: "ratio", id: `J${i - 1}`, ratio: 0.5 },
          { type: "ratio", id: `J${i - 2}`, ratio: 0.5 },
        ],
      });
    }
    const dagRecord: IModelRecord = { ...base, laws };
    const kinematics = prepareRelationKinematics(
      dagRecord,
      modelState(dagRecord),
      poseModel(dagRecord),
    );
    const tip = relationThing(dagRecord, `p${count - 1}`);
    const drivers = kinematics.collectDrivers(tip, null);
    assert.deepEqual(
      drivers.map((d) => d.id),
      ["J1", "J0"],
    );
  });

  it("collapses concentric invariant sphere rotations to a single rest evaluation and prunes below depth 1", () => {
    // N = 6 coincident concentric spheres rotating on the same pivot (3^6 + 42 = 771 naive states).
    const parts: IAutoMovieModelElement[] = [
      { id: "fixed", shape: { type: "sphere", radius: 0.1 } },
      { id: "ball", shape: { type: "sphere", radius: 0.05 } },
    ];
    const connections: IAutoMovieModelConnection[] = [
      { parent: { part: null }, child: { part: "fixed" } },
      { parent: { part: null }, child: { part: "ball" } },
    ];
    const joints: IAutoMovieModelJoint[] = [];
    for (let i: number = 0; i < 6; ++i) {
      joints.push({
        id: `spin${i}`,
        kind: "hinge",
        axis:
          i % 3 === 0
            ? { x: 1, y: 0, z: 0 }
            : i % 3 === 1
              ? { x: 0, y: 1, z: 0 }
              : { x: 0, y: 0, z: 1 },
        at: { part: null },
        rides: i === 0 ? null : `spin${i - 1}`,
        travel: 45,
        reverse: 45,
        carries: i === 5 ? ["ball"] : [],
      });
    }
    const record: IModelRecord = buildRecord({ parts, connections, joints });
    const a = relationThing(record, "ball");
    const b = relationThing(record, "fixed");
    const kinematics = prepareRelationKinematics(
      record,
      modelState(record),
      poseModel(record),
    );
    const allDrivers = kinematics.collectDrivers(a, b);
    assert.equal(allDrivers.length, 6);
    const activeDrivers = kinematics.filterActiveDrivers(a, b, allDrivers);
    assert.equal(activeDrivers.length, 0);

    let evaluations: number = 0;
    const measure = prepareRelationApart(a, b, 0);
    const worst = searchRelationWorst(
      activeDrivers,
      weldDistance(1),
      (at) => {
        ++evaluations;
        return measure(kinematics.poseOf(at));
      },
      null,
    );
    assert.equal(evaluations, 1);
    assert.ok(worst !== undefined && worst.miss.missing > 0.14);

    // Separately verify partial pruning below depth 1 skips the pruned prefix and preserves first-worst tie.
    const d0 = {
      id: "d0",
      axisEnds: [[0, -1, 1]],
      restRow: [0],
      endIntervals: [[-1, 1] as const],
      fullIntervals: [[-1, 1] as const],
      innerRows: [],
      finiteSamples: true,
    };
    const d1 = {
      id: "d1",
      axisEnds: [[0, -1, 1]],
      restRow: [0],
      endIntervals: [[-1, 1] as const],
      fullIntervals: [[-1, 1] as const],
      innerRows: [],
      finiteSamples: true,
    };
    const visited: string[] = [];
    const partialWorst = searchRelationWorst(
      [d0, d1],
      0,
      (at) => {
        const key: string = `${at.d0![0]},${at.d1![0]}`;
        visited.push(key);
        // Tie at (-1, 0) and (1, -1) with missing = 5; (-1, 0) must win.
        const missing: number =
          key === "-1,0" || key === "1,-1" ? 5 : 1;
        return { missing, reason: "test" };
      },
      (assigned) => {
        // Root is unbounded (Infinity), d0=0 is pruned (0 <= near), d0=-1 and d0=1 descend.
        if (!assigned.has("d0")) return Infinity;
        return assigned.get("d0")![0] === 0 ? 0 : Infinity;
      },
    );
    assert.deepEqual(visited, [
      "-1,0",
      "-1,-1",
      "-1,1",
      "1,0",
      "1,-1",
      "1,1",
    ]);
    assert.deepEqual(partialWorst?.at, { d0: [-1], d1: [0] });
  });

  it("certifies exact ratio=1 geared couplings whose follower shares the leader's exact travel stops", () => {
    // Models a springy band carrying two opposing cups coupled by an exact 1:1 geared swivel
    // (`swivelR = 1 * swivel`, both with range [0, 90]). IEEE-754 monotone bounds keep
    // `canPrune` true so the 8-hinge + geared pair discharges at root with 0 narrow evaluations.
    const layout: Layout = parallelHingeChains(4, 0.24, 8);
    const parts: IAutoMovieModelElement[] = [
      ...layout.parts,
      box("cupL", 0.04, 0.08, 0.08),
      box("cupR", 0.04, 0.08, 0.08),
    ];
    const connections: IAutoMovieModelConnection[] = [
      ...layout.connections,
      { parent: { part: "bar-left-3", align: { z: "max" } }, child: { part: "cupL" } },
      { parent: { part: "bar-right-3", align: { z: "max" } }, child: { part: "cupR" } },
    ];
    const joints: IAutoMovieModelJoint[] = [
      ...(layout.joints ?? []),
      { id: "swivelL", kind: "hinge", at: { part: "cupL" }, rides: "hinge-left-3", travel: 90, carries: ["cupL"] },
      { id: "swivelR", kind: "hinge", at: { part: "cupR" }, rides: "hinge-right-3", travel: 90, carries: ["cupR"] },
    ];
    const base: IModelRecord = buildRecord({ parts, connections, joints });
    const coupled: IModelRecord = {
      ...base,
      laws: [{ id: "swivelR", reversible: true, terms: [{ type: "ratio", id: "swivelL", ratio: 1 }] }],
    };
    const a: IRelationThing = relationThing(coupled, "cupL");
    const b: IRelationThing = relationThing(coupled, "cupR");
    const kinematics = prepareRelationKinematics(
      coupled,
      modelState(coupled),
      poseModel(coupled),
    );
    const drivers = kinematics.collectDrivers(a, b);
    assert.equal(kinematics.canPrune(drivers), true);
    let evaluations: number = 0;
    const worst = searchRelationWorst(
      drivers,
      weldDistance(2),
      () => {
        ++evaluations;
        throw new Error("should be discharged at root");
      },
      (assigned, includeInner) => {
        const sep: number = kinematics.apartLowerBound(a, b, drivers, assigned, includeInner);
        return sep === -Infinity ? Infinity : 0 - sep;
      },
    );
    assert.equal(worst, undefined);
    assert.equal(evaluations, 0);
    assert.deepEqual(
      runCheck(coupled, [{ type: "apart", things: ["cupL"], from: ["cupR"] }]),
      [],
    );
  });
});
