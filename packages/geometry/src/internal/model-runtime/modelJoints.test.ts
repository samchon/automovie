import type {
  IAutoMovieModelPlace,
  IAutoMovieModelProducts,
  IAutoMovieModelRepeat,
  IAutoMovieRigCouplingTable,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { rotateVector } from "../rotation/quaternion/rotateVector";
import { assembleTestModel } from "../test/model/assembleTestModel";
import type { ICoursePath } from "./ICoursePath";
import type { IModelInput } from "./IModelInput";
import type { IModelRecord } from "./IModelRecord";
import { ModelIssues } from "./ModelIssues";
import { coursePath } from "./coursePath";
import { modelJoints } from "./modelJoints";
import { modelReader } from "./modelReader";
import { placeModel } from "./placeModel";

const PLAIN: IModelInput = {
  id: "thing", family: "thing", name: "thing", stands: false, dimensions: {},
  provenance: { models: {}, bands: {}, figures: {}, units: {} },
  parts: [], connections: [], joints: [], sites: [], materials: [], images: [], fragments: [], lines: [],
  physics: null,
};

const tables = (record: IModelRecord): readonly IAutoMovieRigCouplingTable[] =>
  (record.statedRig?.couplings ?? []).filter((one) => one.type === "table");

describe("modelJoints", (): void => {
  test("a rolling radius needs a turn and cannot erase a stop when invalid", (): void => {
    const input: IModelInput = {
      ...PLAIN,
      joints: [
        { id: "slide", kind: "slider", at: { part: null }, carries: [], travel: 2, rollingRadius: 0.3 },
        { id: "stop", kind: "hinge", at: { part: null }, carries: [], travel: 360, rollingRadius: 0 },
        { id: "wheel", kind: "hinge", at: { part: null }, carries: [], travel: 360, rollingRadius: 0.3 },
      ],
    };
    const issues: ModelIssues = new ModelIssues();
    const layout: ReturnType<typeof placeModel> = placeModel(input, (): never => assert.fail("No part to place"), issues);
    const { joints, affordances }: ReturnType<typeof modelJoints> = modelJoints(layout.input, layout, [], issues);
    assert.deepEqual(joints.map(
      ({ id, axes }: IAutoMovieModelProducts.IJoint): [string, string, IAutoMovieModelProducts.IAxis["range"]] =>
        [id, axes[0]!.unit, axes[0]!.range],
    ), [
      ["slide", "m", [0, 2]], ["stop", "deg", [0, 360]], ["wheel", "deg", null],
    ]);
    assert.deepEqual(affordances.map(
      ({ id, rollingRadius }: IAutoMovieModelPlace): [string, number | undefined] => [id, rollingRadius],
    ), [
      ["slide", undefined], ["stop", undefined], ["wheel", 0.3],
    ]);
    assert.deepEqual(issues.errors.map(
      ({ kind, segments, value }: ModelIssues["errors"][number]): readonly ModelIssues["errors"][number]["value"][] =>
        [kind, ...segments, value],
    ), [
      ["unsupported", "joints", 0, "rollingRadius", 0.3],
      ["range", "joints", 1, "rollingRadius", 0],
    ]);
  });

  test("a travel closing an open path swaps its two copies and returns for either sign", () => {
    for (const step of [1, -1]) {
      const record: IModelRecord = assembleTestModel({
        ...PLAIN,
        parts: [{ id: "step", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } }],
        repeats: [{
          parts: ["step"], count: 2,
          course: { type: "path", pieces: [{ length: 3 }] },
          travels: { id: "run", by: { of: "motor" }, step, closed: true },
        }],
      });
      const rows = tables(record);
      assert.equal(rows.length, 2);
      for (const [i, table] of rows.entries()) {
        assert.ok(table.repeats);
        const expected = [
          { leader: 0, follower: 0 }, { leader: step, follower: i ? -3 : 3 },
          { leader: 2 * step, follower: 0 },
        ];
        assert.deepEqual(table.rows.map(({ leader, follower }) => ({
          leader: leader || 0, follower: follower || 0,
        })), step > 0 ? expected : expected.reverse());
      }
    }
  });

  test("the links of a closed chain go round without end, each from its own place", (): void => {
    const corners = [[0, 0, 0], [1, 0, 90], [1, 1, 180], [0, 1, 270]] as const;
    const record: IModelRecord = assembleTestModel({
      ...PLAIN,
      parts: [{ id: "link", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } }],
      joints: [{ id: "wheel", kind: "hinge", endless: true, at: { part: null }, carries: [] }],
      repeats: [{
        parts: ["link"],
        course: { type: "places", places: corners.map(([x, y, z]) => ({ part: null, offset: { x, y }, turn: { z } })) },
        travels: { id: "chain", by: { of: "wheel" }, step: 90, closed: true },
      }],
    });
    assert.equal(record.joints.length, 1 + 4 * 3);
    assert.equal(record.links["link-2"], "chain2-turn");
    const turns = tables(record).filter(({ id }) => id.includes("-turn"));
    for (const { rows, repeats } of turns) {
      assert.equal(repeats, true);
      assert.deepEqual([rows[0], rows.at(-1)!.leader], [{ leader: 0, follower: 0 }, 360]);
      // One round of the course is one whole turn of each link.
      assert.ok(Math.abs(rows.at(-1)!.follower - 360) < 1e-9);
    }
    for (const { rows } of tables(record).filter(({ id }) => !id.includes("-turn")))
      assert.ok(Math.abs(rows.at(-1)!.follower) < 1e-9);
  });

  test("copies on an open course stop at its ends and rest at their own places", (): void => {
    const record: IModelRecord = assembleTestModel({
      ...PLAIN,
      parts: [{ id: "leaf", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } }],
      repeats: [{
        parts: ["leaf"], count: 2,
        course: { type: "places", places: [0, 1, 2, 4].map((y) => ({ part: null, offset: { y } })) },
        travels: { id: "door", by: { of: "lift" }, step: 0.5 },
      }],
    });
    assert.deepEqual(record.joints.map(({ id, axes }) => [id, axes[0]!.range]), [["door0-y", [0, 4]], ["door1-y", [-1, 3]]]);
    assert.deepEqual(tables(record)[1]!.rows, [
      { leader: -0.5, follower: -1 }, { leader: 0.5, follower: 1 }, { leader: 1, follower: 3 },
    ]);
  });

  test("copies on a path keep their distance along it, round without end or up to its end", (): void => {
    const make = (
      closed: boolean, turns: boolean,
    ): IModelRecord => assembleTestModel({
      ...PLAIN,
      parts: [{ id: "step", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } }],
      repeats: [{
        parts: ["step"], spacing: 0.5,
        course: {
          type: "path", turns,
          pieces: [{ length: 1 }, { radius: 0.5, turn: 180 }, ...(closed ? [{ length: 1 }, { radius: 0.5, turn: 180 }] : [])],
          ...(closed && { closed: true }),
        },
        travels: { id: "run", by: { of: "motor" }, step: 90 },
      }],
    });
    const round: number = 2 + Math.PI;
    const chain: IModelRecord = make(true, true);
    const turned = tables(chain).filter(({ id }) => id.includes("-turn"));
    assert.equal(turned.length, Math.ceil(round / 0.5));
    for (const { rows, repeats } of turned) {
      assert.equal(repeats, true);
      assert.deepEqual(rows[0], { leader: 0, follower: 0 });
      assert.ok(Math.abs(rows.at(-1)!.leader - round * 180) < 1e-6 && Math.abs(rows.at(-1)!.follower - 360) < 1e-6);
    }
    // The first copy goes a metre straight ahead before it turns.
    const ahead = tables(chain).find(({ id }) => id.includes("run0-z"))!;
    assert.ok(ahead.rows.some(({ leader, follower }) => Math.abs(leader - 180) < 1e-6 && Math.abs(follower - 1) < 1e-9));
    // Steps that keep their direction slide and never turn.
    assert.ok(make(true, false).joints.every(({ id }) => !id.includes("-turn")));
    // An open path of 1 m and half a circle holds one copy at each half metre.
    const door: IModelRecord = make(false, true);
    assert.equal(tables(door).filter(({ id }) => id.includes("-turn")).length, Math.floor((1 + Math.PI / 2) / 0.5) + 1);
    const third = tables(door).find(({ id }) => id.includes("run2-turn"))!;
    assert.equal(third.repeats, undefined);
    assert.ok(Math.abs(third.rows.at(-1)!.follower - 180) < 1e-6);
  });

  test("equal steps fill a whole path, and one step of the coordinate is one of them", (): void => {
    const lap: number = 2 + Math.PI;
    const make = (given: Partial<IAutoMovieModelRepeat>): IModelRecord => assembleTestModel({
      ...PLAIN,
      parts: [{ id: "step", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } }],
      repeats: [{
        parts: ["step"],
        course: { type: "oval", lap, radius: 0.5 },
        travels: { id: "run", by: { of: "motor" }, step: 1 },
        ...given,
      }],
    });
    for (const [given, count] of [
      [{ spacing: { most: 0.5 } }, Math.ceil(lap / 0.5)],
      [{ spacing: { least: 0.5 } }, Math.floor(lap / 0.5)],
      [{ count: 7 }, 7],
    ] as const) {
      const turns = tables(make(given)).filter(({ id }) => id.includes("-turn"));
      assert.equal(turns.length, count);
      // Once round takes as many steps as there are copies.
      for (const { rows } of turns) assert.ok(Math.abs(rows.at(-1)!.leader - count) < 1e-9);
    }
  });

  test("distance travel keeps metres and heading across a lap with unequal nominal and fitted pitches", () => {
    const lap = 4 + Math.PI;
    const side = [{ length: 2 }, { radius: 0.5, turn: 180 }];
    const make = (turns: boolean, step: number | "distance") => {
      const record = assembleTestModel({
        ...PLAIN,
        parts: [{ id: "shoe", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } }],
        repeats: [{
          parts: ["shoe"], spacing: { most: 0.4 },
          course: { type: "path", closed: true, turns, pieces: [...side, ...side] },
          travels: { id: "run", by: { of: "motor" }, step },
        }],
        rig: { channels: [{ id: "motor", unit: "m", range: null, rest: 0 }], couplings: [] },
      });
      const reader = modelReader(record, { tables: ["pose"], sites: [] });
      return (motor: number, copy = 0) => {
        const pose = reader.read({ type: "pose", state: { motor: [motor] } });
        assert.ok(pose.success);
        return pose.value.parts[copy]!.transform!;
      };
    };
    for (const turns of [true, false]) {
      const at = make(turns, "distance");
      for (const run of [lap + 0.6, 0.6 - lap, 0.6, 0, lap, -lap]) {
        const { translation, rotation } = at(run);
        assert.ok(Math.abs(translation.z - (run % lap === 0 ? 0 : 0.6)) < 1e-9);
        assert.ok(Math.abs(translation.x) < 1e-9);
        assert.ok(Math.abs(rotateVector(rotation, { x: 0, y: 0, z: 1 }).z - 1) < 1e-9);
      }
      const back = at(0.6 - lap / 2);
      assert.ok(Math.abs(back.translation.z - 1.4) < 1e-9);
      assert.ok(Math.abs(back.translation.x - 1) < 1e-9);
      assert.ok(Math.abs(rotateVector(back.rotation, { x: 0, y: 0, z: 1 }).z - (turns ? -1 : 1)) < 1e-9);
      assert.ok(Math.abs(at(lap / 18 + 0.1, 17).translation.z - 0.1) < 1e-9);
    }
    for (const pitch of [0.4, -0.4]) {
      const at = make(true, pitch);
      assert.ok(Math.abs(at(pitch).translation.z - lap / 18) < 1e-9);
      assert.ok(Math.abs(at(18 * pitch).translation.z) < 1e-9);
    }
  });

  test("distance travel keeps distinct coordinates when both ends of a rigid link sample the lap seam", () => {
    const lap = 24 + Math.PI / 2;
    const record = assembleTestModel({
      ...PLAIN,
      parts: [{ id: "link", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.4 } }],
      repeats: [{
        parts: ["link"], spacing: { most: 0.4 },
        course: { type: "oval", lap, radius: 0.25, link: 0.4 },
        travels: { id: "run", by: { of: "motor" }, step: "distance" },
      }],
    });
    assert.equal(record.model.parts.length, 64);
    for (const { rows } of tables(record)) {
      assert.equal(rows[0]!.leader, 0);
      assert.ok(Math.abs(rows.at(-1)!.leader - lap) < 1e-12);
      for (let i = 1; i < rows.length; ++i)
        assert.ok(rows[i]!.leader > rows[i - 1]!.leader);
    }
  });

  test("distance travel measures unequal chords and the return to the first place", () => {
    const record = assembleTestModel({
      ...PLAIN,
      parts: [{ id: "leaf", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } }],
      repeats: [{
        parts: ["leaf"],
        course: { type: "places", places: [0, 1, 3].map((y) => ({ part: null, offset: { y } })) },
        travels: { id: "run", by: { of: "motor" }, step: "distance", closed: true },
      }],
    });
    assert.deepEqual(tables(record)[1]!.rows, [
      { leader: 0, follower: 0 }, { leader: 2, follower: 2 },
      { leader: 5, follower: -1 }, { leader: 6, follower: 0 },
    ]);
  });

  test("distance travel rejects coincident origins while numeric travel allows in-place turns", () => {
    const make = (course: IAutoMovieModelRepeat["course"], step: number | "distance") =>
      assembleTestModel({
        ...PLAIN,
        indices: { repeats: [3] },
        parts: [{ id: "leaf", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } }],
        repeats: [{
          parts: ["leaf"], count: 3, course,
          travels: { id: "run", by: { of: "motor" }, step, closed: true },
        }],
      });
    const circle = { type: "circle" } as const;
    assert.equal(tables(make(circle, 1)).length, 3);
    const invalid = (error: unknown): boolean => {
      assert.ok(error instanceof ModelIssues);
      assert.deepEqual(error.errors.map(({ kind, segments }) => [kind, segments]), [
        ["range", ["repeats", 3, "travels"]],
      ]);
      return true;
    };
    assert.throws(() => make(circle, 0), invalid);
    assert.throws(() => make(circle, Number.MAX_VALUE), invalid);
    assert.throws(() => make(circle, "distance"), invalid);
    for (const heights of [[0, 0, 1], [0, 1, 0]])
      assert.throws(() => make({
        type: "places", places: heights.map((y) => ({ part: null, offset: { y } })),
      }, "distance"), invalid);
  });

  test("shared ends reject a negative capacity even one ulp short of a full pitch", () => {
    const build = (length: number) => assembleTestModel({
      ...PLAIN,
      parts: [{ id: "bar", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.5 } }],
      repeats: [{
        parts: ["bar"], count: 3,
        course: { type: "path", sharedEnds: true, link: 0.5, pieces: [{ length }] },
      }],
    });
    assert.ok(build(1));
    assert.throws(() => build(1 - Number.EPSILON / 2), (error: unknown) => {
      assert.ok(error instanceof ModelIssues);
      assert.ok(error.errors.some(({ kind, segments }) => kind === "range" && segments[0] === "repeats"));
      return true;
    });
  });

  test("shared ends keep consecutive rigid links together through a turn for either driving sign", () => {
    for (const step of ["distance", -2] as const) {
      const record = assembleTestModel({
        ...PLAIN,
        parts: [{ id: "link", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.495 } }],
        repeats: [{
          parts: ["link"], count: 5, spacing: 0.5,
          course: {
            type: "path", link: 0.5, sharedEnds: true,
            pieces: [{ length: 2.25 }, { radius: 0.28, turn: 90 }, { length: 2.5 }],
          },
          travels: { id: "run", by: { of: "drive" }, step },
        }],
        rig: { channels: [{ id: "drive", unit: "m", range: null, rest: 0 }], couplings: [] },
      });
      const reader = modelReader(record, { tables: ["pose"], sites: [] });
      for (const travel of [0.3, 1.837, 0, 0.5, 0.671, 1.15, 2.29, 0.3]) {
        const drive = step === "distance" ? travel : -4 * travel;
        const pose = reader.read({ type: "pose", state: { drive: [drive] } });
        assert.ok(pose.success);
        let x = 0;
        let z = travel - 0.25;
        for (const part of pose.value.parts) {
          const { translation, rotation } = part.transform!;
          const half = rotateVector(rotation, { x: 0, y: 0, z: 0.25 });
          assert.ok(Math.hypot(translation.x - half.x - x, translation.z - half.z - z) < 1e-6);
          x = translation.x + half.x;
          z = translation.z + half.z;
          const offset = z <= 2.25 ? x : x >= 0.28 ? z - 2.53 : Math.hypot(x - 0.28, z - 2.25) - 0.28;
          assert.ok(Math.abs(offset) < 1e-6);
        }
      }
    }
  });

  test("a shared pin opens by rounding alone, where links placed one by one part between the rows", (): void => {
    const [link, count]: readonly [number, number] = [0.5, 5];
    const course = {
      type: "path", link, sharedEnds: true,
      pieces: [{ length: 2.25 }, { radius: 0.28, turn: 90 }, { length: 2.5 }],
    } as const;
    const record: IModelRecord = assembleTestModel({
      ...PLAIN,
      parts: [{ id: "link", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.495 } }],
      repeats: [{ parts: ["link"], count, course, travels: { id: "run", by: { of: "drive" }, step: "distance" } }],
      rig: { channels: [{ id: "drive", unit: "m", range: null, rest: 0 }], couplings: [] },
    });
    // The first link slides along X and Z and turns. Each other one only turns on the link before it.
    assert.deepEqual(record.joints.map(({ id, parent }) => [id, parent]), [
      ["run0-x", null], ["run0-z", "run0-x"], ["run0-turn", "run0-z"],
      ...[1, 2, 3, 4].map((i) => [`run${i}-turn`, `run${i - 1}-turn`]),
    ]);
    const path: ICoursePath = coursePath(course);
    const limit: number = path.length - (count - 1) * link;
    const reader = modelReader(record, { tables: ["pose"], sites: [] });
    for (let i: number = 0; i < 200; ++i) {
      const pose = reader.read({ type: "pose", state: { drive: [limit * (i + 0.5) / 200] } });
      assert.ok(pose.success);
      const ends = pose.value.parts.map(({ transform }) => {
        const { translation: { x, z }, rotation } = transform!;
        const half = rotateVector(rotation, { x: 0, y: 0, z: link / 2 });
        return [[x - half.x, z - half.z], [x + half.x, z + half.z]] as const;
      });
      for (let k: number = 1; k < count; ++k) {
        const [[, front], [rear]] = [ends[k - 1]!, ends[k]!];
        assert.ok(Math.hypot(front[0] - rear[0], front[1] - rear[1]) <= 1e-12, `pin ${k} at ${i}`);
      }
    }
    // The control gives each link its own middle and heading halfway between the same rows.
    const leaders: readonly number[] = tables(record).find(({ id }) => id.includes("run4-turn"))!.rows.map(({ leader }) => leader);
    let widest: number = 0;
    for (let i: number = 1; i < leaders.length; ++i) {
      const [from, to] = [path.chain!.pins(leaders[i - 1]!, count), path.chain!.pins(leaders[i]!, count)];
      const ends = Array.from({ length: count }, (_, k) => {
        const [a, b, c, d] = [from[k]!, from[k + 1]!, to[k]!, to[k + 1]!];
        const [dx, dz] = [b.x - a.x + d.x - c.x, b.z - a.z + d.z - c.z];
        const [x, z] = [(a.x + b.x + c.x + d.x) / 4, (a.z + b.z + c.z + d.z) / 4];
        const scale: number = link / 2 / Math.hypot(dx, dz);
        return [[x - scale * dx, z - scale * dz], [x + scale * dx, z + scale * dz]] as const;
      });
      for (let k: number = 1; k < count; ++k)
        widest = Math.max(widest, Math.hypot(ends[k - 1]![1][0] - ends[k]![0][0], ends[k - 1]![1][1] - ends[k]![0][1]));
    }
    assert.ok(widest > 1e-9, `${widest}`);
  });

  test("a stiff link lies on a path with both of its ends at exact chord length", (): void => {
    const [radius, link] = [0.25, 0.4];
    const pieces = [{ length: 1 }, { radius, turn: 180 }, { length: 1 }, { radius, turn: 180 }] as const;
    const path: ICoursePath = coursePath({
      type: "path", closed: true, link, pieces,
    });
    const barePath: ICoursePath = coursePath({
      type: "path", closed: true, pieces,
    });
    const distanceToOval = (x: number, z: number): number => {
      if (z >= 0 && z <= 1) return Math.min(Math.abs(x), Math.abs(x - 2 * radius));
      const zc: number = z > 1 ? 1 : 0;
      return Math.abs(Math.hypot(x - radius, z - zc) - radius);
    };
    for (const way of [0.1, 0.5, 0.9, 1.0, 1.15, 1.3, 1 + Math.PI * radius / 2, path.length - 0.05]) {
      const { translation, rotation } = path.at(way);
      const axis = rotateVector(rotation, { x: 0, y: 0, z: 1 });
      const ends = ([-1, 1] as const).map((side) => ({
        x: translation.x + side * (link / 2) * axis.x,
        z: translation.z + side * (link / 2) * axis.z,
      }));
      // Both physical ends of the stiff link lie on the track within 1e-6 m at exact rigid chord length.
      for (const end of ends) {
        assert.ok(distanceToOval(end.x, end.z) < 1e-6, `way=${way} end=(${end.x},${end.z})`);
        assert.ok(end.x >= -1e-6 && end.x <= 2 * radius + 1e-6, `way=${way} x=${end.x}`);
      }
      assert.ok(Math.abs(Math.hypot(ends[1]!.x - ends[0]!.x, ends[1]!.z - ends[0]!.z) - link) <= 1e-12);
    }
    // On a flat straight, the link midpoint matches the bare path exactly.
    const flat = path.at(0.5).translation;
    const bareFlat = barePath.at(0.5).translation;
    assert.ok(Math.hypot(flat.x - bareFlat.x, flat.z - bareFlat.z) < 1e-12);
    // In the middle of a turn the chord lies nearer to its centre by the chord sagitta.
    const { translation } = path.at(1 + Math.PI * radius / 2);
    assert.ok(Math.abs(translation.z - 1 - Math.sqrt(radius * radius - (link / 2) * (link / 2))) < 1e-9);

    // MovingWalkway-sized ovals keep every pallet end (including k=0 comb straddle) seated on the track within 1e-6 m.
    for (const { length, pitch, turn } of [
      { length: 8, pitch: 0.4, turn: 0.25 },
      { length: 6, pitch: 0.5, turn: 0.3 },
    ]) {
      const lap: number = 2 * length + 2 * Math.PI * turn;
      const oval: ICoursePath = coursePath({ type: "oval", lap, radius: turn, link: pitch });
      const count: number = Math.ceil(lap / pitch);
      const step: number = lap / count;
      for (let k: number = 0; k < count; ++k) {
        const { translation: mid, rotation } = oval.at((k * step) % lap);
        const dir = rotateVector(rotation, { x: 0, y: 0, z: 1 });
        for (const side of [-1, 1] as const) {
          const x: number = mid.x + side * (pitch / 2) * dir.x;
          const z: number = mid.z + side * (pitch / 2) * dir.z;
          assert.ok(x >= -turn - 1e-6 && x <= turn + 1e-6, `k=${k} x=${x} turn=${turn}`);
          const beyond: number = Math.max(0, Math.abs(z) - length / 2);
          assert.ok(
            Math.abs(Math.hypot(x, beyond) - turn) < 1e-6,
            `k=${k} side=${side} off track: x=${x}, z=${z}, turn=${turn}`,
          );
        }
      }
    }
  });

  test("a formed part has one target for each other shape, and its site goes along", (): void => {
    const box = (height: number) => ({ type: "box", width: 1, height, depth: 1 }) as const;
    const record: IModelRecord = assembleTestModel({
      ...PLAIN,
      parts: [{ id: "cushion", shape: box(2) }],
      sites: [{ id: "top", at: { part: "cushion", align: { y: "max" } } }],
      formings: [{
        id: "sink", part: "cushion", by: { of: "press" },
        rows: [{ at: 0 }, { at: 1, shape: box(1), sites: [{ site: "top", at: { part: null, offset: { y: 0.5 } } }] }],
      }],
    });
    const { geometry } = record.model.parts[0]!;
    assert.ok(geometry.type === "mesh");
    const [target] = geometry.mesh.targets!;
    assert.equal(target!.name, "sink#1");
    for (const [i, y] of Array.from(geometry.mesh.positions).entries())
      assert.ok(Math.abs(target!.positions[i]! - (i % 3 === 1 ? -y / 2 : 0)) < 1e-12);
    assert.deepEqual(record.statedRig!.channels!.map(({ id }) => id), ["sink#1"]);
    assert.equal(record.model.affordances.find(({ id }) => id === "top")!.rides, "sink-top-y");
    assert.deepEqual(record.joints[0]!.axes[0]!.range, [-0.5, 0]);
  });

  test("modelCouplings indexes rig channels once when tabulating many formula couplings", (): void => {
    let channelIdReads: number = 0;
    const count: number = 30;
    const channels = Array.from({ length: count }, (_, i) => {
      const ownId: string = `ch_${i}`;
      return {
        get id(): string {
          ++channelIdReads;
          return ownId;
        },
        unit: "m" as const,
        rest: 0,
        range: { least: 0, most: 1 },
      };
    });
    const joints = Array.from({ length: count }, (_, i) => ({
      id: `j_${i}`,
      kind: "slider" as const,
      at: { part: null },
      carries: [],
      travel: 1,
    }));
    const couplings = Array.from({ length: count }, (_, i) => ({
      type: "formula" as const,
      id: `f_${i}`,
      leader: { of: `ch_${i}` },
      follower: { of: `j_${i}` },
      value: { type: "*" as const, left: 2, right: "leader" as const },
      within: 1e-4,
    }));
    const record: IModelRecord = assembleTestModel({
      ...PLAIN,
      joints,
      rig: { channels, couplings },
    });
    assert.equal(tables(record).length, count);
    // Old tabulate() called channels.find per formula (~465+ id reads);
    // indexing channels once reads channel.id <= 120 times (including rig setup).
    assert.ok(channelIdReads <= 150, `expected <= 150 channel.id reads, got ${channelIdReads}`);
  });
});
