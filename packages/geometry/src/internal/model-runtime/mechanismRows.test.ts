import { nclose } from "@automovie/config";
import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelJoint,
  IAutoMovieModelLine,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { modelForms } from "../model-form/modelForms";
import { prepareAxisAngle, rotateVector } from "../rotation/quaternion";
import { assembleTestModel } from "../test/model/assembleTestModel";
import type { IJointLaw } from "../articulated-rig/IJointLaw";
import type { IModelInput } from "./IModelInput";
import type { IModelRecord } from "./IModelRecord";
import { ModelIssues } from "./ModelIssues";
import { assembleModel } from "./assembleModel";
import { lineTransmission } from "./lineTransmission";
import { modelReader } from "./modelReader";

/** Small bodies at places of the XY plane, and joints that move them. */
function linkage(
  places: Record<string, readonly [number, number]>, joints: readonly IAutoMovieModelJoint[],
  couplings: readonly IAutoMovieModelCoupling[],
  assemble: (input: IModelInput) => IModelRecord = assembleTestModel,
): IModelRecord {
  return assemble({
    id: "linkage", name: "linkage", family: "case", dimensions: {}, stands: false,
    provenance: { bands: {}, models: {}, figures: {}, units: {} },
    parts: Object.keys(places).map((id) => ({ id, shape: { type: "sphere", radius: 0.005 } })),
    connections: Object.entries(places).map(([part, [x, y]]) =>
      ({ child: { part }, parent: { part: null, offset: { x, y } } })),
    joints: [...joints], rig: { couplings }, sites: [], physics: null, materials: [], images: [], fragments: [], lines: [],
  });
}

/** A hinge about +Z at a place of the XY plane. */
const hinge = (
  id: string, [x, y]: readonly [number, number], carries: string[], rest: Partial<IAutoMovieModelJoint> = {},
): IAutoMovieModelJoint =>
  ({ id, kind: "hinge", at: { part: null, offset: { x, y }, turn: { x: 90 } }, carries, rides: null, ...rest } as IAutoMovieModelJoint);

/** What keeps a point of one part at its distance from one of another. */
const loop = (
  follower: string, leader: string, point: string, against: string, rest: object = {},
): IAutoMovieModelCoupling =>
  ({ type: "linkage", id: `${follower}-link`, leader: { of: leader }, follower: { of: follower },
    point: { part: point }, against: { part: against }, ...rest });

/** The rows by which a joint follows its only leader. */
function rowsOf(record: IModelRecord, id: string): readonly IJointLaw.IRow[] {
  const [term] = record.laws!.find((law) => law.id === id)!.terms;
  assert.ok(term?.type === "table");
  return term.table;
}

test("a rod keeps a slider its length from the pin of a crank", (): void => {
  // The crank rests at its dead centre, 0.05 m toward the slider, so it leads.
  const record: IModelRecord = linkage({ pin: [0.05, 0], block: [0.2, 0] }, [
    { id: "stroke", kind: "slider", at: { part: null, offset: { x: 0.2 }, turn: { z: 180 } }, carries: ["block"], rides: null },
    hinge("arm", [0, 0], ["pin"], { travel: 90 }),
  ], [loop("arm", "stroke", "pin", "block")]);
  const stroke = modelReader(record, { tables: ["state"], sites: [] }).read({ type: "state", state: { arm: [90] } });
  assert.ok(stroke.success);
  assert.ok(nclose(0.2 - stroke.value.state.stroke![0]!, Math.sqrt(0.15 ** 2 - 0.05 ** 2), 1e-12));
});

test("two cranks on one slider take the same stroke from it", (): void => {
  const crank = (id: string, side: number): IAutoMovieModelJoint =>
    hinge(id, [0, 0], [`pin${id}`], { travel: side > 0 ? 90 : 0, reverse: side > 0 ? 0 : 90 });
  const record: IModelRecord = linkage({ pinup: [0.05, 0], pindown: [0.05, 0], block: [0.2, 0] }, [
    { id: "stroke", kind: "slider", at: { part: null, offset: { x: 0.2 }, turn: { z: 180 } }, carries: ["block"], rides: null },
    crank("up", 1), crank("down", -1),
  ], ["up", "down"].map((id) => loop(id, "stroke", `pin${id}`, "block")));
  const [up, down] = ["up", "down"].map((id) => rowsOf(record, id));
  assert.equal(up!.at(-1)!.leader, down!.at(-1)!.leader);
  assert.equal(down!.at(-1)!.follower, -90);
});

test("the shortest link of a four-bar linkage turns the whole way round with every loop closed", (): void => {
  // Crank 0.1, coupler 0.3, rocker 0.25 and ground 0.3 m, with the crank along the ground at rest.
  const across: number = (0.3 ** 2 - 0.25 ** 2 + 0.2 ** 2) / (2 * 0.2);
  const pin = [0.1, 0] as const;
  const joint = [0.1 + across, Math.sqrt(0.3 ** 2 - across ** 2)] as const;
  const ground = [0.3, 0] as const;
  const record: IModelRecord = linkage({ pin, tip: joint, end: joint }, [
    hinge("arm", [0, 0], ["pin"], { travel: 360 }),
    hinge("rocker", ground, ["tip"]),
    hinge("coupler", pin, ["end"], { rides: "arm" }),
  ], [
    loop("rocker", "arm", "tip", "pin"),
    loop("coupler", "arm", "end", "", { against: { part: null, offset: { x: ground[0] } } }),
  ]);
  const reader = modelReader(record, { tables: ["state"], sites: [] });
  const turn = (angle: number, [x, y]: readonly [number, number], [cx, cy]: readonly [number, number]): readonly [number, number] => {
    const at = rotateVector(prepareAxisAngle({ x: 0, y: 0, z: 1 })(angle), { x: x - cx, y: y - cy, z: 0 });
    return [at.x + cx, at.y + cy];
  };
  const rows = rowsOf(record, "rocker");
  assert.ok(rows.length > 32);
  // The turn about +Z is the turn of the hinge, whose axis looks the other way or the same.
  const sense: number = Math.sign(rotateVector(record.model.affordances[0]!.frame.rotation, { x: 0, y: 1, z: 0 }).z);
  for (const { leader } of rows) {
    const read = reader.read({ type: "state", state: { arm: [leader] } });
    assert.ok(read.success);
    const { rocker, coupler } = read.value.state;
    const tip = turn(sense * rocker![0]!, joint, ground);
    const crankPin = turn(sense * leader, pin, [0, 0]);
    assert.ok(nclose(Math.hypot(tip[0] - crankPin[0], tip[1] - crankPin[1]), 0.3, 1e-9));
    // Between its own rows the coupler is a hundredth of a millimetre off at most.
    const end = turn(sense * leader, turn(sense * coupler![0]!, joint, pin), [0, 0]);
    assert.ok(Math.hypot(end[0] - tip[0], end[1] - tip[1]) < 1e-4);
  }
  assert.ok(nclose(rows.at(-1)!.follower, 0, 1e-9));
});

test("a loop is refused where it cannot go on, where nothing leads it and where a third joint opens it", (): void => {
  const crank = (travel?: number): IAutoMovieModelJoint =>
    hinge("arm", [0, 0], ["pin"], { ...(travel !== undefined && { travel }) });
  const rod = [loop("arm", "stroke", "pin", "block")];
  const slider = (rest: object = {}): IAutoMovieModelJoint =>
    ({ id: "stroke", kind: "slider", at: { part: null, offset: { x: 0.2 }, turn: { z: 180 } }, carries: ["block"], rides: null, ...rest });
  const places = { pin: [0.05, 0], block: [0.2, 0], table: [0, 0] } as const;
  // A slider at the dead centre of its crank could turn it either way.
  assert.throws(() => linkage(places, [slider({ travel: 0.05 }), crank()], rod), /stroke cannot lead arm beyond 0,/);
  assert.throws(() => linkage(places, [slider(), crank()], rod), /must state its range/);
  assert.throws(() => linkage(places, [slider({ rides: "bed" }), crank(90),
    { id: "bed", kind: "slider", at: { part: null }, carries: ["table"], rides: null, travel: 1 }], rod), /since bed moves a part of it alone/);
  assert.throws(() => linkage(places, [slider(), crank(90)],
    [loop("arm", "stroke", "pin", "block", { point: { part: null } })]), /arm must move the point/);
  // A crank that is longer than its rod can only turn until the rod stands square to the slider's way.
  assert.throws(() => linkage({ pin: [0.15, 0], block: [0.2, 0] }, [slider(), crank(90)], rod),
    /arm cannot lead stroke beyond 19\.4/);
});

test("a linkage keeps what it reaches, and its follower stands still beyond a dead centre", (): void => {
  const issues: ModelIssues = new ModelIssues();
  const record: IModelRecord = linkage({ pin: [0.15, 0], block: [0.2, 0] }, [
    { id: "stroke", kind: "slider", at: { part: null, offset: { x: 0.2 }, turn: { z: 180 } }, carries: ["block"], rides: null },
    hinge("arm", [0, 0], ["pin"], { travel: 90 }),
  ], [loop("arm", "stroke", "pin", "block")], (input) => assembleModel(input, (shape, physical) => issues.take(modelForms({ shape, physical })), issues));
  assert.match(issues.errors.map(({ reason }) => reason).join(" / "), /arm cannot lead stroke beyond 19\.4/);
  const reader = modelReader(record, { tables: ["state"], sites: [] });
  const stroke = (angle: number): number => {
    const read = reader.read({ type: "state", state: { arm: [angle] } });
    if (Math.sin(angle * Math.PI / 180) > 1 / 3) {
      assert.ok(!read.success);
      assert.deepEqual(read.errors.map(({ reason }) => reason), ["No transmission interval on stroke"]);
    } else assert.ok(read.success);
    assert.ok(read.value);
    return read.value.state.stroke![0]!;
  };
  // The rod of 0.05 m stands square to the slider's way where the crank's sine is a third.
  assert.ok(nclose(0.2 - stroke(90), Math.sqrt(0.15 ** 2 - 0.05 ** 2), 1e-6));
  assert.equal(stroke(60), stroke(90));
  assert.ok(stroke(10) > 0 && stroke(10) < stroke(90));

  // Multi-turn rotary travel (720 deg) still catches the exact first dead centre and retains reached rows + ordered stop finding.
  const multiIssues: ModelIssues = new ModelIssues();
  const multiRecord: IModelRecord = linkage({ pin: [0.15, 0], block: [0.2, 0] }, [
    { id: "stroke", kind: "slider", at: { part: null, offset: { x: 0.2 }, turn: { z: 180 } }, carries: ["block"], rides: null },
    hinge("arm", [0, 0], ["pin"], { travel: 720 }),
  ], [loop("arm", "stroke", "pin", "block")], (input) =>
    assembleModel(input, (shape, physical) => multiIssues.take(modelForms({ shape, physical })), multiIssues));
  assert.equal(multiIssues.errors.length, 1);
  assert.match(multiIssues.errors[0]!.reason, /arm cannot lead stroke beyond 19\.4/);
  const multiReader = modelReader(multiRecord, { tables: ["state"], sites: [] });
  const multiStroke = (angle: number): number => {
    const read = multiReader.read({ type: "state", state: { arm: [angle] } });
    if (angle > Math.asin(1 / 3) * 180 / Math.PI) {
      assert.ok(!read.success);
      assert.deepEqual(read.errors.map(({ reason }) => reason), ["No transmission interval on stroke"]);
    } else assert.ok(read.success);
    assert.ok(read.value);
    return read.value.state.stroke![0]!;
  };
  assert.ok(nclose(0.2 - multiStroke(720), Math.sqrt(0.15 * 0.15 - 0.05 * 0.05), 1e-6));
  assert.equal(multiStroke(60), multiStroke(720));
  assert.ok(multiStroke(10) > 0 && multiStroke(10) < multiStroke(720));
});

/** A hook on a rope between a fixed end and a winch, 5 m up, over a sheave of 0.1 m. */
function hoist(line: Partial<IAutoMovieModelLine> = {}): IModelRecord {
  return assembleTestModel({
    id: "hoist", name: "hoist", family: "case", dimensions: {}, stands: false,
    provenance: { bands: {}, models: {}, figures: {}, units: {} },
    parts: [
      { id: "hook", shape: { type: "box", width: 0.1, depth: 0.1, height: 0.1 } },
      { id: "winch", shape: { type: "box", width: 0.1, depth: 0.1, height: 0.1 } },
    ],
    connections: [
      { child: { part: "hook" }, parent: { part: null, offset: { y: 1 } } },
      { child: { part: "winch" }, parent: { part: null, offset: { x: 0.1, y: 5 } } },
    ],
    joints: [
      { id: "take", kind: "slider", at: { part: null, turn: { z: 90 } }, carries: ["winch"], travel: 2 },
      { id: "lift", kind: "slider", at: { part: null, turn: { z: 90 } }, carries: ["hook"] },
    ],
    rig: { couplings: [{ type: "line", id: "reeve", leader: { of: "take" }, follower: { of: "lift" }, line: "rope" }] },
    sites: [], physics: null, materials: [], images: [], fragments: [],
    lines: [{
      id: "rope", from: { part: null, offset: { x: -0.1, y: 5 } }, to: { part: "winch" }, radius: 0.005,
      through: [{ at: { part: "hook" }, round: { radius: 0.1, axis: { x: 0, y: 0, z: 1 }, side: { x: 0, y: -1, z: 0 } } }],
      ...line,
    }],
  });
}

test("a hook that hangs from two parts of a rope moves half as far as the rope is taken in", (): void => {
  const record: IModelRecord = hoist();
  assert.ok(rowsOf(record, "lift").length > 1);
  const reader = modelReader(record, { tables: ["span", "state"], sites: [] });
  const rest: number = 8 + 0.1 * Math.PI;
  for (const taken of [0, 0.5, 1.3, 2]) {
    const [span, state] = reader.batch([
      { type: "span", line: "rope", state: { take: [taken] } }, { type: "state", state: { take: [taken] } },
    ]);
    assert.ok(span.success && state.success);
    assert.ok(nclose(span.value.span.length, rest, 0.005), `${span.value.span.length}`);
    assert.ok(nclose(state.value.state.lift![0]!, taken / 2, 0.005), `${state.value.state.lift![0]}`);
  }
});

test("a hoist keeps the same stroke with part of the sheave radius stated as clearance", (): void => {
  // Two vertical legs of four metres and a half turn of radius 0.1 m.
  const length: number = 8 + 0.1 * Math.PI;
  const reference: IModelRecord = hoist({ length });
  const raised: IModelRecord = hoist({
    length,
    through: [{
      at: { part: "hook" },
      round: {
        radius: 0.075, clearance: 0.025,
        axis: { x: 0, y: 0, z: 1 }, side: { x: 0, y: -1, z: 0 },
      },
    }],
  });
  assert.deepEqual(rowsOf(raised, "lift"), rowsOf(reference, "lift"));
  const reader = modelReader(raised, { tables: ["span", "state"], sites: [] });
  for (const taken of [0, 0.5, 1.3, 2]) {
    const [span, motion] = reader.batch([
      { type: "span", line: "rope", state: { take: [taken] } },
      { type: "state", state: { take: [taken] } },
    ]);
    assert.ok(span.success && motion.success);
    assert.ok(nclose(span.value.span.length, length, 0.005));
    assert.ok(nclose(motion.value.state.lift![0]!, taken / 2, 0.005));
  }
});

test("a passing coupling whose slider runs parallel to the plane is refused, while a crossing slider passes", (): void => {
  const parallel = (): IModelRecord =>
    linkage({ pin: [0, 0], gate: [0, 0] }, [
      { id: "slide", kind: "slider", at: { part: null }, carries: ["pin"], rides: null, travel: 1 },
      { id: "open", kind: "slider", at: { part: null }, carries: ["gate"], rides: null, travel: 1 },
    ], [{
      type: "passing", id: "pass", leader: { of: "slide" }, follower: { of: "open" },
      point: { part: "pin" }, plane: { part: null }, over: 0.5,
    }]);
  assert.throws(parallel, /cross the plane within its stroke/);
  // Positive control: slider along +Y crosses the +Y plane at y = 0.25.
  const crossing: IModelRecord = linkage({ pin: [0, 0], gate: [0, 0] }, [
    { id: "slide", kind: "slider", at: { part: null, turn: { z: 90 } }, carries: ["pin"], rides: null, travel: 1 },
    { id: "open", kind: "slider", at: { part: null }, carries: ["gate"], rides: null, travel: 1 },
  ], [{
    type: "passing", id: "pass", leader: { of: "slide" }, follower: { of: "open" },
    point: { part: "pin" }, plane: { part: null, offset: { y: 0.25 } }, over: 0.5,
  }]);
  assert.deepEqual(rowsOf(crossing, "open"), [
    { leader: 0, follower: 0 },
    { leader: 0.25, follower: 0 },
    { leader: 0.75, follower: 1 },
    { leader: 1, follower: 1 },
  ]);
});

test("lineTransmission reuses interval endpoints instead of rebuilding right vectors on each split", (): void => {
  let directionXReads: number = 0;
  const direction = {
    get x(): number {
      ++directionXReads;
      return 0;
    },
    y: 1,
    z: 0,
  };
  const axis = { x: 0, y: 0, z: 1 };
  const arm = { x: 0.2, y: 0, z: 0 };
  const start = { x: 0.2, y: 0.3, z: 0 };
  const { rows } = lineTransmission(axis, arm, start, direction, 0.15, 1e-5);
  assert.ok(rows.length >= 16, `expected curved subdivision, got ${rows.length} rows`);
  // Every emitted knot lies on the exact resting distance 0.3.
  for (const { leader, follower } of rows) {
    const tip = rotateVector(prepareAxisAngle(axis)(follower), arm);
    const dx: number = start.x - tip.x;
    const dy: number = start.y + leader - tip.y;
    const dz: number = start.z - tip.z;
    assert.ok(nclose(Math.sqrt(dx * dx + dy * dy + dz * dz), 0.3, 1e-12));
  }
  // Old append rebuilt right on both parent and right child (2*rows.length reads);
  // passing right down builds each interior knot once (rows.length + 2 reads).
  assert.ok(
    directionXReads <= rows.length + 3,
    `expected <= ${rows.length + 3} direction.x reads, got ${directionXReads} for ${rows.length} rows`,
  );
});

test("default linkage tolerance honors the 1e-5 m contract while explicit within tightens subdivision", (): void => {
  // Projected rotary-to-slider linkage: pin at (0.02, 0) rotates 90 deg about +Z while slider keeps
  // X-distance along +X, so f(theta) = 0.02 * (cos(theta) - 1) m. The first 1/32 interval (2.8125 deg)
  // misses at its midpoint by ~6.02 um, which fits the declared 1e-5 m default without 3-part retry.
  const buildProjected = (within?: number): IModelRecord =>
    linkage(
      { pin: [0.02, 0], block: [0.02, 0] },
      [
        hinge("arm", [0, 0], ["pin"], { travel: 90 }),
        {
          id: "slide",
          kind: "slider",
          at: { part: null, offset: { x: 0.02 } },
          carries: ["block"],
          rides: null,
        },
      ],
      [
        loop("slide", "arm", "block", "pin", {
          along: { x: 1, y: 0, z: 0 },
          ...(within !== undefined ? { within } : {}),
        }),
      ],
    );
  const maxMidpointMiss = (rows: readonly IJointLaw.IRow[]): number => {
    let worst: number = 0;
    for (let i: number = 1; i < rows.length; ++i) {
      const a = rows[i - 1]!;
      const b = rows[i]!;
      const midDeg: number = 0.5 * (a.leader + b.leader);
      const interp: number = 0.5 * (a.follower + b.follower);
      const exact: number = 0.02 * (Math.cos((midDeg * Math.PI) / 180) - 1);
      worst = Math.max(worst, Math.abs(interp - exact));
    }
    return worst;
  };
  const defaultRows = rowsOf(buildProjected(), "slide");
  // Every published row is exact within 1e-12 m, and midpoint chord error stays within 1e-5 m.
  for (const { leader, follower } of defaultRows) {
    const exact: number = 0.02 * (Math.cos((leader * Math.PI) / 180) - 1);
    assert.ok(nclose(follower, exact, 1e-12), `row at ${leader} deg off by ${follower - exact}`);
  }
  assert.ok(maxMidpointMiss(defaultRows) <= 1e-5, `default midpoint miss ${maxMidpointMiss(defaultRows)}`);
  // Default 1e-5 m avoids over-subdividing into 1e-6 rows (<= 33 rows vs > 60 at explicit 1e-6).
  assert.ok(defaultRows.length <= 33, `expected <= 33 default rows, got ${defaultRows.length}`);

  // Positive control: explicit within: 1e-6 still subdivides to honor the tighter caller bound.
  const tightRows = rowsOf(buildProjected(1e-6), "slide");
  assert.ok(tightRows.length > 60, `expected > 60 rows for explicit 1e-6, got ${tightRows.length}`);
  assert.ok(defaultRows.length * 2 < tightRows.length);
  assert.ok(maxMidpointMiss(tightRows) <= 1e-6, `explicit 1e-6 midpoint miss ${maxMidpointMiss(tightRows)}`);
});
