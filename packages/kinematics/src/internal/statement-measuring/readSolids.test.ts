import type { IAutoMovieRig, IAutoMovieStaging } from "@automovie/interface";
import {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceReading,
} from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { poseRow } from "../pose-solve/poseRow";
import { rowError } from "../pose-solve/rowError";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import type { IMeasuringScene } from "./IMeasuringScene";
import { bodyOfSolid } from "./bodyOfSolid";
import { prepareSolidOwners } from "./prepareSolidOwners";
import { boundSolids } from "./boundSolids";
import { createGroundReuse } from "./createGroundReuse";
import { prepareGround } from "./prepareGround";
import { prepareSolidReader } from "./prepareSolidReader";
import { projectGap } from "./projectGap";
import { readSolids } from "./readSolids";
import { sweepScene } from "./sweepScene";

test("packed solid owners skip absent bodies and preserve link numbers after body reordering", () => {
  const rig = makeSolidLinksRig("many", [0, 1, 2]);
  const { staging } = timeStaging({
    ...TRIAL_SETTING, id: "owners", end: atMoment("end"),
    bodies: [placeBody("first", rig), placeBody("last", rig)],
    statements: [momentAt("begin", 0), momentAt("end", 1)],
  });
  const { bodies, first } = AutoMovieKinematicsClearanceMeasuring.prepare({
    rigs: staging.bodies.map((body) => body.rig),
  }).value;
  assert.ok(first[1]! > 0);
  for (const count of [8, 16]) {
    const offsets = new Int32Array(count).fill(-1);
    offsets[1] = first[1]!;
    offsets[count - 1] = first[0]!;
    let reads = 0;
    const observed = new Proxy(offsets, {
      get(target, key) {
        if (typeof key === "string" && Number.isInteger(Number(key))) ++reads;
        return Reflect.get(target, key, target);
      },
    });
    const owner = prepareSolidOwners({ bodies, first: observed, slack: 0, pairs: [] });
    assert.deepEqual(owner.placed, [1, count - 1]);
    for (let pass = 0; pass < 2; ++pass)
      for (let i = 0; i < bodies.links.length; ++i)
        assert.equal(owner(i), bodyOfSolid(offsets, i));
    assert.equal(reads, count);
  }
});

test.each([-1, 1])("pose rows retain a signed gap below one rounding step (side %i)", (sign) => {
  const x = sign * 2 ** -54;
  const rig: IAutoMovieRig = {
    ...makeSolidLinksRig("ball", [0]),
    links: [{ id: "ball", mass: null, solids: [
      { kind: "sphere", id: "shell", material: "surface", radius: 0.5, transform: TRIAL_ORIGIN },
    ] }],
  };
  const roots = [[x, 0], [2, 0], [x, 2]].map(([x, y]) => ({
    ...TRIAL_ORIGIN, position: { x: x!, y: y!, z: 0 },
  }));
  const { staging, schedule } = timeStaging({
    ...TRIAL_SETTING, id: "signed", end: atMoment("end"),
    bodies: roots.map((place, i) => placeBody(`ball${i}`, rig, { place }, false)),
    statements: [momentAt("begin", 0), momentAt("end", 1)],
  });
  const { bodies, first } = AutoMovieKinematicsClearanceMeasuring.prepare({
    rigs: staging.bodies.map((body) => body.rig),
  }).value;
  const solids = {
    bodies, first, slack: 0,
    pairs: [1, 2].map((b) => ({
      statement: 0, rank: 0 as const, pair: { type: "apart" as const, a: 0, b, gap: 0 },
    })),
  };
  const ground = prepareGround({
    staging, seconds: schedule.seconds, second: 0, side: "right", kept: [], ways: [], moved: [], solids, bases: null,
  }, []);
  const scene = sweepScene(ground, {
    bodies: roots.map((root, body) => ({ body, root, values: new Float64Array(), velocity: null, rates: null })),
  }, [{ body: 0, root: true, coordinates: new Int32Array() }]);
  const tolerance = 2 ** -56;
  const asked = { least: sign > 0 ? 1 : -Infinity, most: sign > 0 ? Infinity : 1, leastRate: 0, mostRate: 0 };
  const rows = (numbers: number[]) => boundSolids(
    readSolids({ ...scene, upperOnlySolids: new Set([0]) }, solids, numbers, null, []),
    () => 0, asked, 0, tolerance,
  );
  const row = rows([0])[0]!;
  assert.equal(row.value, 1);
  assert.equal(rowError(poseRow([], row, { statement: 0 })), -sign * 4);
  for (const side of [1, 0, -1]) {
    const value = -sign * side * 2 ** -65;
    const tolerance = 2 ** -10;
    const posed = poseRow([], {
      ...row, value, tolerance,
      reading: { ...row.reading!, distance: value, near: value, far: value, residual: { near: 0, far: 0 } },
      asked: { ...asked, least: sign > 0 ? tolerance : -Infinity, most: sign < 0 ? -tolerance : Infinity },
    }, { statement: 0 });
    assert.equal(-sign * rowError(posed) > 1, side === 1);
  }
  for (const width of [0, Number.EPSILON]) {
    const narrowed = poseRow([], {
      ...row,
      reading: { ...row.reading!, near: 1 - 3 * Number.EPSILON, far: 1 + 4 * Number.EPSILON,
        residual: { near: -3 * Number.EPSILON, far: 4 * Number.EPSILON } },
      asked: { ...asked, least: 1, most: 1 + width },
      tolerance: Number.EPSILON,
    }, { statement: 0 });
    assert.equal(narrowed.lower, narrowed.upper);
    assert.equal(narrowed.lower, width === 0 ? -0.5 : 0);
    assert.equal(Math.abs(rowError(narrowed)), width === 0 ? 4 : 3);
  }
  if (sign < 0) {
    for (const order of [[0, 1], [1, 0]]) {
      const both = rows(order);
      const winner = both.find((one) => one.asked.most === 1)!;
      assert.equal(winner.pair, 1);
      assert.equal(Math.abs(winner.change[1]!), 1);
      assert.ok(both.find((one) => one.pair === 0)!.change.every((n) => n === 0));
    }
  }
});

test("touching residual bounds still select the strictly nearer sphere and its derivative", () => {
  const d = 2 ** -54;
  const roots = [[0, 0], [2, 0], [0, 2]].map(([x, y]) => ({
    ...TRIAL_ORIGIN, position: { x: x!, y: y!, z: 0 },
  }));
  const { staging, schedule } = timeStaging({
    ...TRIAL_SETTING, id: "overlap", end: atMoment("end"),
    bodies: roots.map((place, i) => placeBody(`ball${i}`, {
      ...makeSolidLinksRig("ball", [0]),
      links: [{ id: "ball", mass: null, solids: [{
        kind: "sphere", id: "shell", material: "surface", radius: 0.5,
        transform: { ...TRIAL_ORIGIN, position: { x: i === 1 ? d : 0, y: i === 1 ? d / 2 : i === 2 ? d : 0, z: 0 } },
      }] }],
    }, { place }, false)),
    statements: [momentAt("begin", 0), momentAt("end", 1)],
  });
  const { bodies, first } = AutoMovieKinematicsClearanceMeasuring.prepare({
    rigs: staging.bodies.map((body) => body.rig),
  }).value;
  const solids = {
    bodies, first, slack: 0,
    pairs: [1, 2].map((b) => ({
      statement: 0, rank: 0 as const, pair: { type: "apart" as const, a: 0, b, gap: 0 },
    })),
  };
  const ground = prepareGround({
    staging, seconds: schedule.seconds, second: 0, side: "right", kept: [], ways: [], moved: [], solids, bases: null,
  }, []);
  const scene = sweepScene(ground, {
    bodies: roots.map((root, body) => ({ body, root, values: new Float64Array(), velocity: null, rates: null })),
  }, [{ body: 0, root: true, coordinates: new Int32Array() }]);
  for (const order of [[0, 1], [1, 0]]) {
    const gaps = readSolids({ ...scene, upperOnlySolids: new Set([0]) }, solids, order, null, []);
    const rows = boundSolids(gaps, () => 0, { least: -Infinity, most: 1, leastRate: 0, mostRate: 0 }, 0, d);
    const winner = rows.find((one) => one.asked.most === 1)!;
    assert.equal(winner.pair, 1);
    assert.equal(Math.abs(winner.change[1]!), 1);
    assert.ok(rows.find((one) => one.pair === 0)!.change.every((n) => n === 0));
  }
});

test("two links sharing one prepared subset keep their own placements in both directions", () => {
  const link = { parent: -1, line: null, solids: [{
    kind: "sphere" as const, id: "ball", material: "rubber", radius: 0.5, transform: TRIAL_ORIGIN,
  }] };
  const bodies = AutoMoviePhysicsClearancePreparing.prepare({ links: [link, link, link] }).value;
  const subset = AutoMoviePhysicsClearancePreparing.prepare({ links: [link] }).value;
  for (const reverse of [false, true]) {
    const reader = prepareSolidReader({
      bodies, first: Int32Array.of(0, 1, 2), slack: 0,
      pairs: [0, 1, 0].map((i) => ({
        statement: 0, rank: 0,
        selected: reverse ? { b: subset } : { a: subset },
        pair: { type: "apart", a: reverse ? 2 : i, b: reverse ? i : 2, gap: 0 },
      })),
    });
    assert.deepEqual(reader.numbers, [0, 1, 0]);
    assert.equal(reader.width, 7 * 5);
    const places = new Float64Array(reader.width);
    for (const [i, x] of [0, 10, 3].entries()) places.set([x, 0, 0, 0, 0, 0, 1], 7 * i);
    const answer = reader.read!(places);
    assert.ok(answer.success);
    assert.deepEqual(answer.value.map(({ distance }) => distance), [2, 6]);
    assert.deepEqual([places[21], places[28]], [0, 10]);
  }
});

test("a selected solid and a whole link never share a witness at the same pose", () => {
  const sphere = (id: string, x: number) => ({
    kind: "sphere" as const, id, material: "rubber", radius: 0.1,
    transform: { ...TRIAL_ORIGIN, position: { x, y: 0, z: 0 } },
  });
  const a = { parent: -1, line: null, solids: [sphere("chosen", 0)] };
  const b = { ...a, solids: [sphere("wall", 0)] };
  const bodies = AutoMoviePhysicsClearancePreparing.prepare({
    links: [{ ...a, solids: [...a.solids, sphere("near", 0.5)] }, b],
  }).value;
  const selected = { a: AutoMoviePhysicsClearancePreparing.prepare({ links: [a] }).value };
  const one = { statement: 0, rank: 0 as const, pair: { type: "apart" as const, a: 0, b: 1, gap: 0 } };
  const reader = prepareSolidReader({
    bodies, first: Int32Array.of(0, 1), slack: 0, pairs: [one, { ...one, selected }, { ...one, selected }],
  });
  assert.deepEqual(reader.numbers, [0, 1, 1]);
  for (const x of [1, 2, 1]) {
    const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, x, 0, 0, 0, 0, 0, 1);
    const read = reader.read!(places);
    assert.ok(read.success);
    assert.ok(Math.abs(read.value[0]!.distance - (x - 0.7)) < 1e-14);
    assert.ok(Math.abs(read.value[1]!.distance - (x - 0.2)) < 1e-14);
  }
});

test("one solid reader keeps directed pairs distinct across poses", () => {
  const ball = {
    kind: "sphere" as const, id: "ball", radius: 0.1, material: "rubber", transform: TRIAL_ORIGIN,
  };
  const link = { parent: -1, line: null, solids: [ball] };
  const bodies = AutoMoviePhysicsClearancePreparing.prepare({ links: [link, link] }).value;
  let reads = 0;
  const pairs = [[0, 1, 0], [1, 0, 0], [0, 1, 0], [0, 1, -0], [0, 1, 1]] as const;
  const reader = prepareSolidReader({
    bodies, first: Int32Array.of(0, 1), slack: 0.001,
    pairs: pairs.map(([a, b, gap]) => ({
      get pair() { ++reads; return { a, b, gap, type: "apart" as const }; },
      statement: null, rank: 0,
    })),
  });
  assert.deepEqual(reader.numbers, [0, 1, 0, 2, 3]);
  assert.ok(reader.read);
  for (const x of [1, 2]) {
    const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, x, 0, 0, 0, 0, 0, 1);
    const indices = [1, 2, 0, 3, 4];
    assert.deepEqual(reader.read(places, undefined, indices.map((i) => reader.numbers[i]!)),
      AutoMoviePhysicsClearanceReading.read({
        bodies, places, pairs: indices.map((i) => {
          const [a, b, gap] = pairs[i]!;
          return { a, b, gap, type: "apart" };
        }),
      }));
  }
  assert.equal(reads, pairs.length);
});

function makeSolidLinksRig(id: string, xs: readonly number[]): IAutoMovieRig {
  const base = createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  return {
    ...base,
    links: xs.map((x, idx) => ({
      id: `link-${idx}`,
      mass: null,
      solids: [
        {
          kind: "box" as const,
          id: `box-${idx}`,
          material: "surface",
          halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
          transform: { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
      ],
    })),
    joints: xs.slice(1).map((_, idx) => ({
      id: `j-${idx}`,
      parent: "link-0",
      child: `link-${idx + 1}`,
      frame: TRIAL_ORIGIN,
      motion: {
        type: "axes" as const,
        axes: [
          {
            id: "s",
            motion: "slide" as const,
            direction: { x: 1, y: 0, z: 0 },
            range: { least: -1, most: 1 },
            rest: 0,
          },
        ],
      },
    })),
  };
}

test("Locate both missing social landing poses before evaluating clearance", () => {
  const rig = makeSolidLinksRig("landing", Array(10).fill(0));
  const { staging, schedule } = timeStaging({
    ...TRIAL_SETTING, id: "landing", end: atMoment("end"),
    bodies: [placeBody("left", rig), placeBody("right", rig)],
    statements: [momentAt("begin", 0), momentAt("end", 1)],
  });
  const prepared = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) });
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  for (const count of [8, 16]) {
    let reads = 0;
    const first = new Proxy(prepared.value.first, {
      get(target, key) {
        if (key === "0" || key === "1") ++reads;
        return Reflect.get(target, key, target);
      },
    });
    const solids: AutoMovieKinematicsStatementMeasuring.ISolids = {
      bodies: prepared.value.bodies, first, slack: 0,
      pairs: Array.from({ length: count }, (_, i) => ({
        pair: { type: "apart", a: i % 2 ? 19 : 9, b: i % 2 ? 9 : 19, gap: 0.12 },
        statement: null, rank: 0,
      })),
    };
    const ground = prepareGround({
      staging, second: 0, side: "right", seconds: schedule.seconds,
      kept: [], ways: [], moved: [], solids, bases: null,
    }, []);
    const reuse = createGroundReuse();
    const prepare = (selected: typeof solids) => prepareGround({
      staging, second: 0, side: "right", seconds: schedule.seconds,
      kept: [], ways: [], moved: [], solids: selected, bases: null,
    }, [], "solve", reuse);
    const shared = prepare(solids);
    const reader = shared.clearance!.reader();
    const next = prepare({ ...solids });
    assert.equal(next.clearance!.owner, shared.clearance!.owner);
    assert.equal(next.clearance!.reader(), reader);
    const reversed = prepare({ ...solids, pairs: [...solids.pairs].reverse() });
    assert.notEqual(reversed.clearance!.reader(), reader);
    assert.deepEqual(reversed.clearance!.reader().distinct, [...reader.distinct].reverse());
    const scene = sweepScene(ground, { bodies: [0, 1].map((body) => ({
      body, root: { ...TRIAL_ORIGIN, position: { x: 0.32 * body, y: 0, z: 0 } },
      values: new Float64Array(9), velocity: null, rates: null,
    })) }, []);
    const numbers = solids.pairs.map((_, i) => i);
    for (const absent of [0, 1]) {
      const partial = sweepScene(ground, { bodies: scene.pose.bodies.filter(({ body }) => body !== absent) }, []);
      const findings: StagedFinding[] = [];
      reads = 0;
      assert.deepEqual(readSolids(partial, solids, numbers, null, findings), []);
      assert.deepEqual(findings.map(({ kind, value, segments }) => [kind, value, segments]),
        numbers.map((number) => ["missing", 10 * absent + 9, ["solids", "pairs", number]]));
      assert.ok(reads <= 16, String(reads));
    }
    for (const absent of [0, 1, -1]) {
      const placing = { ...scene.placing, links: scene.placing.links.map((link, i) =>
        i !== absent ? link : { ...link!, frames: link!.frames.subarray(0, 7 * 9) }) };
      const findings: StagedFinding[] = [];
      reads = 0;
      const gaps = readSolids({ ...scene, placing }, solids, numbers, null, findings);
      if (absent >= 0) {
        assert.deepEqual(gaps, []);
        assert.equal(findings.length, count);
        for (const finding of findings) {
          assert.equal(finding.kind, "missing");
          assert.deepEqual(finding.segments, ["solids", "bodies", "links", 10 * absent + 9]);
        }
      } else {
        assert.deepEqual(findings, []);
        assert.deepEqual(gaps.map(({ pair }) => pair), numbers);
        for (const gap of gaps) assert.ok(Math.abs(gap.distance - 0.12) < 1e-10);
      }
      assert.ok(reads <= 16, String(reads));
    }
  }
});

describe("readSolids zero-alloc and upper-only nearest-pair deferral", (): void => {
  test("different gaps on the same directed links take a linear number of gap reads", () => {
    const ball = {
      kind: "sphere" as const, id: "ball", radius: 0.1, material: "rubber", transform: TRIAL_ORIGIN,
    };
    const link = { parent: -1, line: null, solids: [ball] };
    const bodies = AutoMoviePhysicsClearancePreparing.prepare({ links: [link, link] }).value;
    for (const count of [1, 32, 64]) {
      let reads = 0;
      const pair = (a: number, b: number, type: "apart" | "inside", gap: number) => ({
        pair: { a, b, type, get gap() { ++reads; return gap; } }, statement: null, rank: 0,
      });
      const pairs = [
        ...Array.from({ length: count }, (_, i) => pair(0, 1, "apart", i / count)),
        pair(0, 1, "apart", -0), pair(1, 0, "apart", 0), pair(0, 1, "inside", 0),
      ];
      const order = pairs.map((_, i) => i);
      const selection = [...order, ...order.slice().reverse()];
      const reader = prepareSolidReader({ bodies, first: Int32Array.of(0, 1), slack: 0, pairs }, selection);
      assert.deepEqual(reader.numbers, selection);
      assert.equal(reader.distinct.length, pairs.length);
      assert.ok(reads <= selection.length + 3, String(reads));
      for (const i of order) assert.equal(reader.distinct[i], pairs[i]!.pair);
    }
  });

  test("two witnesses read only their selected columns at the full row stride", (): void => {
    for (const stride of [40, 80]) {
      const columns = new Float64Array(6 * stride);
      const active = [1, stride - 1];
      for (let row = 0; row < 6; ++row)
        for (const i of active) columns[row * stride + i] = row + i;
      let reads = 0;
      const counted = new Proxy(columns, {
        get(values, key) {
          ++reads;
          return Reflect.get(values, key, values);
        },
      });
      const normal = { x: 0.6, y: 0.8, z: 0 };
      const project = (indices: readonly number[] | null): Float64Array => {
        reads = 0;
        const result = new Float64Array(stride);
        projectGap(result, counted, indices, TRIAL_ORIGIN.position, { x: 2, y: 3, z: 1 }, normal, 1);
        projectGap(result, counted, indices, TRIAL_ORIGIN.position, { x: 1, y: 3, z: 1 }, normal, -1);
        return result;
      };
      const dense = project(null);
      assert.equal(reads, 12 * stride);
      assert.ok(active.every((i) => dense[i]! > 0));
      assert.deepEqual(project(active), dense);
      assert.equal(reads, 12 * active.length);
      assert.deepEqual(project([]), new Float64Array(stride));
      assert.equal(reads, 0);
    }
  });

  test("a turn of the shared root changes neither the distance nor its drift between two slides", (): void => {
    const base = makeSolidLinksRig("slides", [0, 1, 4]);
    const rig: IAutoMovieRig = {
      ...base,
      links: base.links.map((link, i) => ({
        ...link,
        solids: [{
          kind: "sphere", id: `ball-${i}`, material: "surface", radius: 0.1,
          transform: { ...TRIAL_ORIGIN, position: i === 2 ? { x: 4, y: 6, z: 3 } : { x: 1, y: 2, z: 3 } },
        }],
      })),
    };
    const { staging, schedule } = timeStaging({
      ...TRIAL_SETTING, id: "shared-root", end: atMoment("end"),
      bodies: [placeBody("slides", rig, { place: TRIAL_ORIGIN }, false)],
      statements: [momentAt("begin", 0), momentAt("end", 1)],
    });
    const { bodies, first } = AutoMovieKinematicsClearanceMeasuring.prepare({
      rigs: staging.bodies.map(({ rig }) => rig),
    }).value;
    const solids: AutoMovieKinematicsStatementMeasuring.ISolids = {
      bodies, first, slack: 0.01,
      pairs: [{ pair: { type: "apart", a: 1, b: 2, gap: 0 }, statement: null, rank: 0 }],
    };
    const ground = prepareGround({
      staging, second: 0, side: "right", seconds: schedule.seconds,
      kept: [], ways: [], moved: [], solids, bases: null,
    }, []);
    const read = (root: boolean, coordinates: Int32Array) => {
      const scene = sweepScene(ground, { bodies: [{
        body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(0, 0),
        velocity: { linear: { x: 2, y: 1, z: 0 }, angular: { x: 0, y: 0, z: 37 } },
        rates: Float64Array.of(0, 2),
      }] }, [{ body: 0, root, coordinates }]);
      const findings: StagedFinding[] = [];
      const [gap] = readSolids(scene, solids, [0], null, findings);
      assert.deepEqual(findings, []);
      assert.ok(gap?.drifts);
      return gap;
    };
    const free = read(true, Int32Array.of(0, 1));
    const held = read(false, Int32Array.of(0));
    assert.equal(held.distance, free.distance);
    const along: number = free.change[7]!;
    assert.ok(along > 0);
    assert.deepEqual(free.change, Float64Array.of(0, 0, 0, 0, 0, 0, -along, along, 0));
    assert.deepEqual(held.change, Float64Array.of(-along, 2 * along));
  });

  test("computes Jacobians only for the single declaration-order nearest pair of an upper-only goal while preserving all distances and ties", (): void => {
    // 2 links on body A (x = 0, -1) x 4 links on body B (x = 1.0, 0.5, 0.5, 2.0) = 8 directed pairs.
    // Nearest distance is 0.3 m (0.5 - 0.1 - 0.1), tied between pair (A0, B1) [index 1] and (A0, B2) [index 2].
    // Declaration-order tie-break MUST select index 1 and skip moveFrameColumns for all other 7 pairs.
    const rigA = makeSolidLinksRig("a", [0, -1]);
    const rigB = makeSolidLinksRig("b", [1.0, 0.5, 0.5, 2.0]);
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: "upper-only-solids",
      end: atMoment("end"),
      bodies: [
        placeBody("a", rigA, { place: TRIAL_ORIGIN }, false),
        placeBody("b", rigB, { place: TRIAL_ORIGIN }, false),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        {
          type: "goal",
          id: "upperGoal",
          when: { type: "moment", at: atMoment("begin") },
          aim: {
            type: "measure",
            measure: { type: "clearance", a: { bodies: ["a"] }, b: { bodies: ["b"] } },
            within: { most: 0.05 },
            tolerance: 0.005,
          },
        },
        {
          type: "goal",
          id: "lowerGoal",
          when: { type: "moment", at: atMoment("begin") },
          aim: {
            type: "measure",
            measure: { type: "clearance", a: { bodies: ["a"] }, b: { bodies: ["b"] } },
            within: { least: 0.1, most: 0.5 },
            tolerance: 0.005,
          },
        },
      ],
    };
    const timed = timeStaging(staging);
    const prepared = AutoMovieKinematicsClearanceMeasuring.prepare({
      rigs: timed.staging.bodies.map(({ rig }) => rig),
    }).value;
    const pairs: AutoMovieKinematicsStatementMeasuring.ISolidPair[] = [];
    for (let i: number = 0; i < 2; ++i) {
      for (let j: number = 0; j < 4; ++j) {
        pairs.push({
          pair: { type: "apart", a: prepared.first[0]! + i, b: prepared.first[1]! + j, gap: 0 },
          statement: 2,
          rank: 1000,
        });
      }
    }
    const solids: AutoMovieKinematicsStatementMeasuring.ISolids = {
      bodies: prepared.bodies,
      first: prepared.first,
      pairs,
      slack: 0.0025,
    };
    const ground = prepareGround(
      {
        staging: timed.staging,
        second: 0,
        side: "right",
        seconds: timed.schedule.seconds,
        kept: [],
        ways: [],
        moved: [],
        solids,
        bases: null,
      },
      [2, 3],
    );
    assert.ok(ground.upperOnlySolids?.has(2) === true, "statement 2 (most only) must be marked upper-only");
    assert.ok(ground.upperOnlySolids?.has(3) !== true, "statement 3 (least + most) must not be marked upper-only");

    const pose = {
      bodies: [
        { body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(0), velocity: { linear: { x: 0.2, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } }, rates: Float64Array.of(0.1) },
        { body: 1, root: TRIAL_ORIGIN, values: Float64Array.of(0, 0, 0), velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } }, rates: Float64Array.of(0, 0, 0) },
      ],
    };
    const unknowns = [
      { body: 0, root: true, coordinates: Int32Array.of(0) },
      { body: 1, root: true, coordinates: Int32Array.of(0, 1, 2) },
    ];
    const scene = sweepScene(ground, pose, unknowns);

    let moveAccesses: number = 0;
    const countedMoves = new Map<number, ReadonlyMap<number, Float64Array>>();
    for (const [body, map] of scene.moves) {
      countedMoves.set(body, {
        get(link: number): Float64Array | undefined {
          ++moveAccesses;
          return map.get(link);
        },
      } as unknown as ReadonlyMap<number, Float64Array>);
    }
    const countedScene: IMeasuringScene = { ...scene, moves: countedMoves };
    const numbers = Array.from({ length: pairs.length }, (_, idx) => idx);
    const findings: StagedFinding[] = [];
    const deferred = readSolids(countedScene, solids, numbers, null, findings);
    assert.deepEqual(findings, []);
    assert.equal(deferred.length, 8, "all 8 distances remain reported in order");
    assert.equal(moveAccesses, 2, "only the 2 endpoint links of the single nearest pair (index 1) invoke moveFrameColumns");

    // Compare against full (non-deferred) evaluation: distances match bit-for-bit, and the
    // winning nearest pair (index 1) has bit-identical change & drift while tied index 2 stays zeroed.
    const fullScene: IMeasuringScene = { ...scene, upperOnlySolids: undefined };
    const full = readSolids(fullScene, solids, numbers, null, []);
    assert.equal(full.length, 8);
    for (let i: number = 0; i < 8; ++i) {
      assert.equal(deferred[i]!.pair, full[i]!.pair);
      assert.equal(deferred[i]!.distance, full[i]!.distance);
      assert.equal(deferred[i]!.exact, full[i]!.exact);
    }
    assert.deepEqual(deferred[1]!.change, full[1]!.change, "winning nearest pair Jacobian is bit-exact");
    assert.equal(deferred[1]!.drifts, full[1]!.drifts);
    assert.ok(deferred[1]!.change.some((v) => v !== 0), "winning nearest pair has non-zero Jacobian");
    assert.ok(deferred[2]!.change.every((v) => v === 0), "later tied pair (index 2) skips Jacobian assembly");

    // If a non-nearest upper-only pair is ALSO referenced by a lower-bounded statement or kept pair,
    // its Jacobian MUST still be computed.
    const mixedSolids: AutoMovieKinematicsStatementMeasuring.ISolids = {
      ...solids,
      pairs: [
        ...pairs,
        // Reuse non-nearest pair index 0 (A0, B0) as a kept physical clearance pair (`statement: null`).
        { pair: pairs[0]!.pair, statement: null, rank: 200 },
      ],
    };
    const mixedNums = [...numbers, 8];
    moveAccesses = 0;
    const mixed = readSolids(countedScene, mixedSolids, mixedNums, null, []);
    assert.equal(mixed.length, 9);
    // Link A0 is cached across pair 1 and pair 8, so only 3 distinct links (A0, B0, B1) are read!
    assert.equal(moveAccesses, 3, "shared kept pair computes its Jacobian while remaining 6 upper-only pairs stay skipped");
    assert.deepEqual(mixed[8]!.change, full[0]!.change, "kept pair Jacobian is bit-exact");
  });

  test("unrolled readSolids Jacobian matches finite differences on rotating + translating links", (): void => {
    const sphere = (id: string) => ({
      parent: -1,
      line: null,
      solids: [
        {
          kind: "sphere" as const,
          id,
          material: "rubber",
          radius: 0.1,
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
      ],
    });
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [sphere("s0"), sphere("s1")],
    });
    assert.equal(prepared.success, true);
    const rigA = createBlockRig({ id: "a", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const rigB = createBlockRig({ id: "b", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: "read-solids-fd",
      end: atMoment("end"),
      bodies: [
        placeBody("a", rigA, { place: TRIAL_ORIGIN }, false),
        placeBody("b", rigB, { place: { position: { x: 0.6, y: 0.3, z: 0.2 }, rotation: TRIAL_ORIGIN.rotation } }, false),
      ],
      statements: [momentAt("begin", 0), momentAt("end", 1)],
    };
    const timed = timeStaging(staging);
    const solids: AutoMovieKinematicsStatementMeasuring.ISolids = {
      bodies: prepared.value,
      first: Int32Array.of(0, 1),
      slack: 0.01,
      pairs: [{ pair: { type: "apart", a: 0, b: 1, gap: 0 }, statement: null, rank: 0 }],
    };
    const ground = prepareGround(
      {
        staging: timed.staging,
        second: 0,
        side: "right",
        seconds: timed.schedule.seconds,
        kept: [],
        ways: [],
        moved: [],
        solids,
        bases: null,
      },
      [],
    );
    const makePose = (dx: number, dy: number, dz: number) => ({
      bodies: [
        { body: 0, root: TRIAL_ORIGIN, values: new Float64Array(0), velocity: { linear: { x: 0.5, y: -0.3, z: 0.2 }, angular: { x: 0, y: 0, z: 0 } }, rates: new Float64Array(0) },
        { body: 1, root: { position: { x: 0.6 + dx, y: 0.3 + dy, z: 0.2 + dz }, rotation: TRIAL_ORIGIN.rotation }, values: new Float64Array(0), velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } }, rates: new Float64Array(0) },
      ],
    });
    const unknowns = [{ body: 1, root: true, coordinates: new Int32Array(0) }];
    const baseScene = sweepScene(ground, makePose(0, 0, 0), unknowns);
    const [baseGap] = readSolids(baseScene, solids, [0], null, []);
    assert.ok(baseGap !== undefined);
    const eps: number = 1e-6;
    const dirs: readonly [number, number, number][] = [
      [eps, 0, 0],
      [0, eps, 0],
      [0, 0, eps],
    ];
    for (let axis: number = 0; axis < 3; ++axis) {
      const [dx, dy, dz] = dirs[axis]!;
      const [plus] = readSolids(sweepScene(ground, makePose(dx, dy, dz), unknowns), solids, [0], null, []);
      const [minus] = readSolids(sweepScene(ground, makePose(-dx, -dy, -dz), unknowns), solids, [0], null, []);
      const fd: number = (plus!.distance - minus!.distance) / (2 * eps);
      assert.ok(Math.abs(baseGap.change[axis]! - fd) < 1e-8, `axis ${axis}: ${baseGap.change[axis]} vs ${fd}`);
    }
    // Drift column (body 0 linear velocity = (0.5, -0.3, 0.2) while body 0 is not in unknowns):
    // d(distance)/dt = -normal . vA = -(baseGap.change[0..2] . vA).
    const expectedDrift: number = -(
      baseGap.change[0]! * 0.5 +
      baseGap.change[1]! * -0.3 +
      baseGap.change[2]! * 0.2
    );
    assert.ok(Math.abs(baseGap.change[6]! - expectedDrift) < 1e-12, `drift: ${baseGap.change[6]} vs ${expectedDrift}`);
  });

  test("preserves exact pair indices, multiplicity and declaration order on findings from deduplicated clearance reads", (): void => {
    const sphere = (id: string) => ({
      parent: -1,
      line: null,
      solids: [
        {
          kind: "sphere" as const,
          id,
          material: "rubber",
          radius: 0.1,
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
      ],
    });
    const bare = { parent: -1, line: null, solids: [] };
    const rigA = makeSolidLinksRig("a", [0, 0.5]);
    const rigB = makeSolidLinksRig("b", [1.0, 1.5]);
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: "read-solids-diag-dedup",
      end: atMoment("end"),
      bodies: [
        placeBody("a", rigA, { place: TRIAL_ORIGIN }, false),
        placeBody("b", rigB, { place: TRIAL_ORIGIN }, false),
      ],
      statements: [momentAt("begin", 0), momentAt("end", 1)],
    };
    const timed = timeStaging(staging);
    // Keep `first = [0, 2]` (links 0..1 on body 0, links 2..3 on body 1) and use `bodies`
    // with 3 links so link 3 is valid for `bodyOfSolid` (body 1) yet out of range of `bodies.links`.
    const preparedThree = AutoMoviePhysicsClearancePreparing.prepare({
      links: [sphere("s0"), bare, sphere("s2")],
    });
    assert.equal(preparedThree.success, true);

    const remappedPairs: readonly AutoMovieKinematicsStatementMeasuring.ISolidPair[] = [
      // valid 0: bare solid on link 1
      { pair: { type: "apart", a: 0, b: 1, gap: 0 }, statement: null, rank: 0 },
      // valid 1: out-of-range link 3 in preparedThree (bodyOfSolid says body 1, bodies.links[3] is undefined)
      { pair: { type: "apart", a: 2, b: 3, gap: 0 }, statement: null, rank: 0 },
      // valid 2: two placed solids, which are read without a finding
      { pair: { type: "apart", a: 0, b: 2, gap: 0 }, statement: null, rank: 0 },
      // valid 3: duplicate of valid 0 -> must report pair 3!
      { pair: { type: "apart", a: 0, b: 1, gap: 0 }, statement: null, rank: 0 },
      // valid 4: duplicate of valid 2 -> read once and answered again
      { pair: { type: "apart", a: 0, b: 2, gap: 0 }, statement: null, rank: 0 },
      // valid 5: duplicate of valid 1 -> must report pair 5!
      { pair: { type: "apart", a: 2, b: 3, gap: 0 }, statement: null, rank: 0 },
    ];
    const solids: AutoMovieKinematicsStatementMeasuring.ISolids = {
      bodies: preparedThree.value,
      first: Int32Array.of(0, 2),
      slack: 0.01,
      pairs: remappedPairs,
    };
    const ground = prepareGround(
      {
        staging: timed.staging,
        second: 0,
        side: "right",
        seconds: timed.schedule.seconds,
        kept: [],
        ways: [],
        moved: [],
        solids,
        bases: null,
      },
      [],
    );
    const pose = {
      bodies: [
        { body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(0), velocity: null, rates: null },
        { body: 1, root: { position: { x: 1, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation }, values: Float64Array.of(0), velocity: null, rates: null },
      ],
    };
    const scene = sweepScene(ground, pose, []);
    // Inject a 2-link buffer on body 1 so `places` has length 7*3 = 21 with link 2 one metre away and link 3 out-of-range.
    const places = new Float64Array(7 * preparedThree.value.links.length);
    places.set(scene.placing.links[0]!.frames, 0);
    places.set(scene.placing.links[1]!.frames.subarray(0, 7), 14);
    const patchedScene: IMeasuringScene = {
      ...scene,
      placing: {
        ...scene.placing,
        links: [
          scene.placing.links[0],
          { ...scene.placing.links[1]!, frames: scene.placing.links[1]!.frames.subarray(0, 7) },
        ],
      },
    };
    const numbers = remappedPairs.map((_, idx) => idx);
    const actualFindings: StagedFinding[] = [];
    const gaps = readSolids(patchedScene, solids, numbers, null, actualFindings);
    // Two spheres of 0.1 m stand one metre apart. Both of its declarations are answered.
    assert.deepEqual(gaps.map(({ pair }) => pair), [2, 4]);
    for (const { distance } of gaps) assert.ok(Math.abs(distance - 0.8) < 1e-12, `${distance}`);

    const direct = AutoMoviePhysicsClearanceReading.read({
      bodies: preparedThree.value,
      places,
      pairs: remappedPairs.map((one) => one.pair),
    });
    assert.equal(direct.success, false);
    assert.deepEqual(actualFindings, direct.errors);
    assert.deepEqual(
      actualFindings.map((f) => f.segments),
      [
        ["pairs", 0, "b"],
        ["pairs", 1, "b"],
        ["pairs", 3, "b"],
        ["pairs", 5, "b"],
      ],
    );
  });

  test("reports each use of an unswept link and preserves the other clearance", (): void => {
    const sphere = (id: string) => ({
      parent: -1,
      line: null,
      solids: [
        {
          kind: "sphere" as const,
          id,
          material: "rubber",
          radius: 0.1,
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
      ],
    });
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [sphere("s0"), sphere("s1"), sphere("s2")],
    });
    assert.equal(prepared.success, true);

    const rigA = createBlockRig({ id: "a", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const rigB = makeSolidLinksRig("b", [0.6, 1.2]);
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: "read-solids-moved-diag",
      end: atMoment("end"),
      bodies: [
        placeBody("a", rigA, { place: TRIAL_ORIGIN }, false),
        placeBody("b", rigB, { place: TRIAL_ORIGIN }, false),
      ],
      statements: [momentAt("begin", 0), momentAt("end", 1)],
    };
    const timed = timeStaging(staging);
    const solids: AutoMovieKinematicsStatementMeasuring.ISolids = {
      bodies: prepared.value,
      first: Int32Array.of(0, 1),
      slack: 0.01,
      pairs: [
        // pair 0: (link 0 on body 0, link 1 on body 1)
        { pair: { type: "apart", a: 0, b: 1, gap: 0 }, statement: null, rank: 0 },
        // pair 1: (link 0 on body 0, link 2 on body 1) — shares link 0
        { pair: { type: "apart", a: 0, b: 2, gap: 0 }, statement: null, rank: 0 },
        // pair 2: duplicate of pair 0
        { pair: { type: "apart", a: 0, b: 1, gap: 0 }, statement: null, rank: 0 },
      ],
    };
    const ground = prepareGround(
      {
        staging: timed.staging,
        second: 0,
        side: "right",
        seconds: timed.schedule.seconds,
        kept: [],
        ways: [],
        moved: [],
        solids,
        bases: null,
      },
      [],
    );
    const pose = {
      bodies: [
        { body: 0, root: TRIAL_ORIGIN, values: new Float64Array(0), velocity: null, rates: null },
        { body: 1, root: TRIAL_ORIGIN, values: Float64Array.of(0), velocity: null, rates: null },
      ],
    };
    const scene = sweepScene(ground, pose, []);
    // The second body supplies only the pose of its first link.
    const truncatedScene: IMeasuringScene = {
      ...scene,
      placing: {
        ...scene.placing,
        links: [
          scene.placing.links[0],
          { ...scene.placing.links[1]!, frames: scene.placing.links[1]!.frames.subarray(0, 7) },
        ],
      },
    };
    // Put two duplicate pairs referencing broken link 2 (`pair 1` and `pair 3`) around valid `pair 0`.
    const dupSolids: AutoMovieKinematicsStatementMeasuring.ISolids = {
      ...solids,
      pairs: [
        solids.pairs[1]!,
        solids.pairs[0]!,
        solids.pairs[1]!,
      ],
    };
    const findings: StagedFinding[] = [];
    const gaps = readSolids(truncatedScene, dupSolids, [0, 1, 2], null, findings);
    assert.equal(gaps.length, 1);
    assert.equal(gaps[0]!.pair, 1);
    // Both uses of link 2 report the same missing pose.
    assert.equal(findings.length, 2);
    assert.equal(findings[0]!.kind, "missing");
    assert.equal(findings[0]!.value, 2);
    assert.deepEqual(findings[0], findings[1]);
  });
});
