import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelLine,
  IAutoMovieModelPart,
  IAutoMovieModelPlace,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieModelShape,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { modelForms } from "../model-form/modelForms";
import { identity } from "../rigid-transforms/transform/identity";
import { assembleTestModel } from "../test/model/assembleTestModel";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type { IModelInput } from "./IModelInput";
import type { IModelRecord } from "./IModelRecord";
import { ModelIssues } from "./ModelIssues";
import { assembleModel } from "./assembleModel";
import { modelCavity } from "./modelCavity";
import { modelDirection } from "./modelDirection";
import { modelProduct } from "./modelProduct";
import { modelReader } from "./modelReader";
import { poseModel } from "./poseModel";
import { prepareModelCores } from "./prepareModelCores";
import { suppliedModel } from "./suppliedModel";

function buildWalkwayRecord(count: number): IModelRecord {
  const parts: IAutoMovieModelElement[] = [];
  const connections: IAutoMovieModelConnection[] = [];
  const joints: IAutoMovieModelJoint[] = [];
  const sites: IAutoMovieModelSite<string>[] = [];
  for (let i: number = 0; i < count; ++i) {
    const partId: string = `pallet_${i}`;
    const jointId: string = `travel_${i}`;
    const siteId: string = `step_${i}`;
    parts.push({
      id: partId,
      shape: { type: "box", width: 0.4, height: 0.05, depth: 0.3 },
    });
    connections.push({
      parent: { part: null, offset: { x: i * 0.5 } },
      child: { part: partId },
    });
    joints.push({
      id: jointId,
      kind: "slider",
      at: { part: null },
      carries: [partId],
      travel: 1,
      reverse: 1,
    });
    sites.push({
      id: siteId,
      at: { part: partId, align: { y: "max" } },
    });
  }
  const input: IModelInput = {
    id: "walkway",
    family: "walkway",
    name: "walkway",
    stands: false,
    dimensions: {},
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    parts,
    connections,
    joints,
    sites,
    materials: [],
    images: [],
    fragments: [],
    lines: [],
    physics: null,
  };
  const issues: ModelIssues = new ModelIssues();
  const record: IModelRecord = assembleModel(
    input,
    (shape: IAutoMovieModelShape, physical: boolean, index: number) =>
      issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]),
    issues,
  );
  assert.equal(issues.errors.length, 0);
  return record;
}

describe("model reader preparation demand", () => {
  test("empty, state and repose skip lookup scans and ordinary pose frames", () => {
    for (const count of [2, 4]) {
      const base = buildWalkwayRecord(count);
      for (const tables of [[], ["state"], ["repose"], ["state", "repose"], ["site"],
        ["state", "site", "extent", "pose"]] as const) {
        let parts = 0;
        let sites = 0;
        let features = 0;
        let frames = 0;
        const record: IModelRecord = {
          ...base,
          model: {
            ...base.model,
            parts: base.model.parts.map((part) => ({
              ...part, get id() { ++parts; return part.id; },
            })),
            affordances: base.model.affordances.map((site) => ({
              ...site, get id() { ++sites; return site.id; },
            })),
          },
          get features() { ++features; return base.features; },
          joints: base.joints.map((joint) => ({
            ...joint, get rest() { ++frames; return joint.rest; },
          })),
        };
        const demand = new Set<string>(tables);
        const moving = demand.has("site");
        const mixed = demand.has("extent");
        const reader = modelReader(record, { tables, sites: moving ? ["step_1"] : [] });
        // Publishing the detached joint table reads each rest frame once.
        // The moving control also prepares the frames used by the slider.
        assert.ok(frames <= count * (moving ? 2 : 1));
        assert.ok(parts <= (mixed ? count : 0));
        assert.ok(features <= (mixed ? 1 : 0));
        assert.ok(sites <= (moving ? base.model.affordances.length : 0));
        if (moving) {
          assert.ok(frames > count && sites > 0);
          if (mixed) assert.ok(parts > 0 && features > 0);
          const site = reader.read({
            type: "site", id: "step_1", placement: identity(), state: { travel_1: [0.25] },
          });
          assert.ok(site.success);
          assert.equal(site.value.frame.translation.x, 0.75);
        }
        if (mixed) {
          const extent = reader.read({
            type: "extent", parts: ["pallet_0"], state: {}, along: { x: 1, y: 0, z: 0 },
          });
          assert.ok(extent.success);
          assert.deepEqual([extent.value.min, extent.value.max], [-0.2, 0.2]);
          assert.equal(features, 1);
        }
        const state = reader.read({ type: "state", state: { travel_0: [0.5] } });
        if (demand.has("state")) {
          assert.ok(state.success);
          assert.deepEqual(state.value.state.travel_0, [0.5]);
        } else {
          assert.ok(!state.success);
          assert.deepEqual(state.errors.map((error) => error.reason), ["Unprepared table."]);
        }
        if (demand.has("repose")) {
          const moved = reader.read({ type: "repose", contacts: { step_1: identity() } });
          assert.ok(moved.success);
          assert.equal(moved.value.model.affordances.find((a) => a.id === "step_1")!.frame.translation.x, 0);
        }
      }
    }
  });

  test("site validation survives empty tables and follows duplicate and solver findings", () => {
    const record = buildWalkwayRecord(1);
    for (const tables of [[], ["sweep"]] as const) {
      const issues = new ModelIssues();
      modelReader(record, { tables, sites: ["step_0", "absent", "absent", "lost"] }, issues);
      assert.deepEqual(issues.errors.map(({ segments, value }) => [segments, value]), [
        [["sites"], null],
        ...(tables.length ? [[["tables", 0], "sweep"]] : []),
        [["sites", 1], "absent"],
        [["sites", 3], "lost"],
      ]);
    }
  });

  test("scene pose without requested sites follows the first physical site and a renamed joint", () => {
    const base = buildWalkwayRecord(2);
    const a = base.model.affordances.find((site) => site.id === "step_0");
    const b = base.model.affordances.find((site) => site.id === "step_1");
    assert.ok(a && b);
    const record: IModelRecord = {
      ...base,
      model: { ...base.model, affordances: [b, { ...a, id: b.id }] },
      scene: { ...base.scene, affordances: [{ ...a, id: "drive" }, b] },
      sceneJointIds: { drive: "travel_0" },
    };
    const request = { type: "pose", state: { travel_0: [0.125], travel_1: [0.25] } } as const;
    const scene = modelReader(record, { tables: ["pose"], sites: [], poseAffordances: "scene" }).read(request);
    const physical = modelReader(record, { tables: ["pose"], sites: [] }).read(request);
    assert.ok(scene.success && physical.success);
    assert.deepEqual(scene.value.affordances.map((site) => [site.id, site.frame.translation.x]),
      [["drive", 0.125], ["step_1", 0.75]]);
    assert.deepEqual(physical.value.affordances.map((site) => site.id), ["step_1", "step_1"]);
  });

  test("state preparation still rejects missing line drawings and out-of-order parents", () => {
    const { record, issues } = testCarriage(1, [{
      id: "tow", radius: 0.01, from: { part: null, contact: "end", overhang: 0.5 },
      to: { part: null, offset: { x: 3 } },
      through: [{ at: { part: null }, round: { radius: 1, clearance: 0, axis: { x: 0, y: 1, z: 0 } } }],
    }]);
    assert.deepEqual(issues.errors, []);
    const span = modelReader(record, { tables: ["span", "state"], sites: [] })
      .read({ type: "span", line: "tow", state: {} });
    assert.ok(span.success);
    assert.equal(span.value.span.from.x, 0.75);
    const missing = { ...record.model, parts: record.model.parts.filter((part) => part.id !== "tow") };
    assert.throws(() => modelReader({ ...record, model: missing }, { tables: ["state"], sites: [] }),
      { name: "RangeError", message: "Missing line drawing tow" });
    const plain = testCarriage(1, []).record;
    assert.ok(modelReader(plain, { tables: ["state"], sites: [] }).read({ type: "state", state: {} }).success);
    assert.throws(() => modelReader({ ...plain, joints: [...plain.joints].reverse() },
      { tables: ["state"], sites: [] }), TypeError);
  });

  test("repose alone isolates each returned cell while retaining the frozen drawing", () => {
    const record = assembleTestModel({
      id: "wedge", family: "wedge", name: "wedge", stands: false, dimensions: {},
      provenance: { bands: {}, units: {}, models: {}, figures: {} },
      parts: [{ id: "prism", shape: { type: "extrusion", depth: 0.5,
        outer: [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 0, y: 3 }] } }],
      connections: [], joints: [], sites: [], lines: [], materials: [], images: [], fragments: [],
      physics: { mass: 2, material: "steel" },
    });
    const reader = modelReader(record, { tables: ["repose"], sites: [] });
    const read = () => {
      const result = reader.read({ type: "repose", contacts: {} });
      assert.ok(result.success);
      const cell = result.value.model.cells.get("prism");
      assert.ok(cell);
      assert.equal(result.value.model.parts[0]!.geometry, record.model.parts[0]!.geometry);
      return cell;
    };
    const first = read();
    const original = first.centroid.x;
    first.centroid.x = 99;
    const second = read();
    assert.notEqual(second, first);
    assert.equal(second.centroid.x, original);
    assert.equal(record.model.cells.get("prism")!.centroid.x, original);
  });
});

test("a batch reads only the state of a prepared table and keeps its neighbour's finding", () => {
  const reader = modelReader(buildWalkwayRecord(1), { tables: ["state"], sites: [] });
  let skipped = 0;
  let measured = 0;
  const [absent, active] = reader.batch([
    { type: "pose", get state() { ++skipped; return { travel_0: [0.75] }; } },
    { type: "state", get state() { ++measured; return { travel_0: [0.25] }; } },
  ] as const);
  assert.equal(skipped, 0);
  assert.equal(measured, 1);
  assert.ok(!absent.success);
  assert.deepEqual(absent.errors.map(({ reason }) => reason), ["Unprepared table."]);
  assert.ok(active.success);
  assert.deepEqual(active.value.state.travel_0, [0.25]);
});

function testCarriage(
  size: number, lines: readonly IAutoMovieModelLine[], indices?: readonly number[],
) {
  const issues: ModelIssues = new ModelIssues();
  const input: IModelInput = {
    id: "carriage", name: "carriage", family: "slide", stands: false,
    dimensions: {}, provenance: { bands: {}, units: {}, models: {}, figures: {} },
    parts: [{ id: "roller", shape: { type: "cylinder", radius: size / 2, height: size } }],
    connections: [{ child: { part: "roller" }, parent: { part: null } }],
    joints: [
      { id: "base", kind: "hinge", at: { part: null }, carries: [], travel: 90 },
      { id: "travel", kind: "slider", at: { part: null }, carries: ["roller"], rides: "base",
        travel: size, reverse: size },
    ],
    sites: [{ id: "end", at: { part: null, offset: { x: 5 * size / 4 } }, length: size }],
    lines, ...(indices && { indices: { lines: indices } }), materials: [], fragments: [], images: [], physics: null,
  };
  const record: IModelRecord = assembleModel(input, (shape, physical, index) =>
    issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]), issues);
  return { record, issues };
}

test("reports tail clearance by the original guide address across rest, motion and recovery", (): void => {
  const missed: string[] = [];
  for (const size of [0.125, 2]) for (const reverse of [false, true]) {
    const round = { radius: 3 * size / 4, clearance: size / 4, axis: { x: 0, y: 1, z: 0 } };
    const held: IAutoMovieModelLine.IEnd = { part: null, contact: "end", overhang: size / 2 };
    const fixed: IAutoMovieModelLine.IEnd = { part: null, offset: { x: 3 * size } };
    const line: IAutoMovieModelLine = {
      id: reverse ? "back" : "out", from: reverse ? fixed : held, to: reverse ? held : fixed,
      through: [{ at: { part: "roller" }, round }], radius: size / 32, roughness: 0.6,
    };
    const { record, issues } = testCarriage(size, [line], [4]);
    assert.deepEqual(issues.errors, []);
    const reader = modelReader(record, { tables: ["pose", "span"], sites: [] });
    const span = { type: "span", line: line.id, state: {} } as const;
    const [rest, fitted, clear, again, repeated] = reader.batch([
      span, { type: "pose", state: {} }, { ...span, state: { travel: [-size / 2] } },
      { type: "pose", state: { travel: [0] } }, span,
    ]);
    assert.deepEqual(rest, repeated);
    assert.deepEqual(rest, reader.read(span));
    assert.deepEqual(fitted, again);
    assert.ok(rest.success && clear.success && fitted.success);
    assert.equal((reverse ? rest.value.span.to : rest.value.span.from).x, 3 * size / 4);
    assert.deepEqual(clear.warnings ?? [], []);
    for (const warnings of [issues.warnings, rest.warnings ?? [], fitted.warnings ?? []]) {
      const contact = warnings.filter((w) => w.kind === "contact");
      const [item] = contact;
      if (contact.length !== 1 || item?.segments.join("/") !== "lines/4/through/0/round/clearance" ||
          item.value !== size / 4 || item.severity !== "warning" || item.verdict?.type !== "violation" ||
          item.verdict.witness.subject !== line.id || item.verdict.representation !== "proxy")
        missed.push(JSON.stringify({ size, reverse, contact }));
    }
  }
  assert.deepEqual(missed, []);
});

test("moving the origin along a cylindrical guide preserves the tail clearance witness", (): void => {
  // The held centre is 1.25 m from the axis. Its half-metre tail ends
  // 0.25 m inside the guide, at the same point for every axial origin.
  for (const y of [0, 70368744177664, -70368744177664]) {
    const line: IAutoMovieModelLine = {
      id: "tow", radius: 0.01, from: { part: null, contact: "end", overhang: 0.5 },
      to: { part: null, offset: { x: 3 } },
      through: [{
        at: { part: null, offset: { y } },
        round: { radius: 1, clearance: 0, axis: { x: 0, y: 1, z: 0 } },
      }],
    };
    const { record, issues } = testCarriage(1, [line]);
    assert.deepEqual(issues.errors, []);
    const reader = modelReader(record, { tables: ["span"], sites: [] });
    const answer = reader.read({ type: "span", line: "tow", state: {} });
    assert.ok(answer.success);
    assert.deepEqual(answer.value.span.from, { x: 0.75, y: 0, z: 0 });
    for (const warnings of [issues.warnings, answer.warnings ?? []]) {
      const hits = warnings.filter((w) => w.kind === "contact");
      assert.deepEqual(hits.map((w) => w.value), [0.25], String(y));
    }
  }
});

test("the first line keeps the grip direction and findings after a second claims it", (): void => {
  const held = { part: null, contact: "end", overhang: 0.5 };
  const first: IAutoMovieModelLine = {
    id: "tow", radius: 0.01, from: held, to: { part: null, offset: { x: 3 } },
    through: [{ at: { part: "roller" }, round: { radius: 1, clearance: 0 } }],
  };
  const other: IAutoMovieModelLine = {
    id: "lift", radius: 0.01, from: held, to: { part: null, offset: { x: 1.25, y: 3 } },
  };
  const { record, issues } = testCarriage(1, [first, other]);
  assert.deepEqual(issues.errors.map((error) => error.reason), ["Several lines orient end"]);
  const alone = testCarriage(1, [first]).record;
  const preparation = { tables: ["site"], sites: ["end"] } as const;
  const actual = modelReader(record, preparation);
  const expected = modelReader(alone, preparation);
  for (const travel of [0, -0.5]) {
    const request = { type: "site", id: "end", state: { travel: [travel] }, placement: identity() } as const;
    const reference = expected.read(request);
    assert.ok(reference.success);
    assert.equal(reference.warnings?.length ?? 0, travel === 0 ? 1 : 0);
    assert.deepEqual(actual.read(request), reference);
  }
});

test("retains usable lines beside independent malformed guide clearances and a separate short span", (): void => {
  const line = (id: string, clearance: number, length?: number): IAutoMovieModelLine => {
    const round = { radius: 1, clearance };
    return {
      id, radius: 0.01, roughness: 0.6, length, from: { part: null, offset: { x: -2 } },
      through: [{ at: { part: "roller" }, round }], to: { part: null, offset: { x: 2 } },
    };
  };
  const { issues, record } = testCarriage(1, [line("first", -1), line("middle", 0, 2), line("last", -2)], [1, 3, 5]);
  assert.deepEqual(record.model.spans.map((item) => item.id), ["first", "middle", "last"]);
  assert.deepEqual(issues.warnings.filter((w) => w.producer === "model.line").map((w) => w.segments), [
    ["lines", 3, "length"],
  ]);
  assert.deepEqual(issues.errors.map(({ segments, kind, value }) => ({ segments, kind, value })), [
    { segments: ["lines", 1, "through", 0, "round", "clearance"], kind: "range", value: -1 },
    { segments: ["lines", 5, "through", 0, "round", "clearance"], kind: "range", value: -2 },
  ]);
});

describe("modelReader rest caching and O(1) lookups", (): void => {
  test("scales linearly across 500 and 1000 repeated sites with O(1) rest state/pose reuse", (): void => {
    const measure = (
      count: number,
    ): {
      readonly affordanceIdReads: number;
      readonly partIdReads: number;
      readonly axesReadsAfterFirst: number;
      readonly axesReadsAfterAll: number;
    } => {
      const base: IModelRecord = buildWalkwayRecord(count);
      let affordanceIdReads: number = 0;
      let partIdReads: number = 0;
      let axesReads: number = 0;

      const watchedAffordances: IAutoMovieModelPlace[] =
        base.model.affordances.map((site: IAutoMovieModelPlace): IAutoMovieModelPlace => {
          const clone: IAutoMovieModelPlace = { ...site };
          const rawId: string = site.id;
          Object.defineProperty(clone, "id", {
            enumerable: true,
            configurable: true,
            get(): string {
              ++affordanceIdReads;
              return rawId;
            },
          });
          return clone;
        });

      const watchedParts: IAutoMovieModelPart[] = base.model.parts.map(
        (part: IAutoMovieModelPart): IAutoMovieModelPart => {
          const clone: IAutoMovieModelPart = { ...part };
          const rawId: string = part.id;
          Object.defineProperty(clone, "id", {
            enumerable: true,
            configurable: true,
            get(): string {
              ++partIdReads;
              return rawId;
            },
          });
          return clone;
        },
      );

      const watchedJoints: IAutoMovieModelProducts.IJoint[] = base.joints.map(
        (joint: IAutoMovieModelProducts.IJoint): IAutoMovieModelProducts.IJoint => {
          const clone: IAutoMovieModelProducts.IJoint = { ...joint };
          const rawAxes = joint.axes;
          Object.defineProperty(clone, "axes", {
            enumerable: true,
            configurable: true,
            get() {
              ++axesReads;
              return rawAxes;
            },
          });
          return clone;
        },
      );

      const watchedRecord: IModelRecord = {
        ...base,
        joints: watchedJoints,
        model: {
          ...base.model,
          parts: watchedParts,
          affordances: watchedAffordances,
        },
      };

      const siteIds: readonly string[] = base.model.affordances.map(
        (site: IAutoMovieModelPlace): string => site.id,
      );
      const reader: IAutoMovieModelReader = modelReader(watchedRecord, {
        tables: ["site", "state", "pose", "mesh"],
        sites: siteIds,
      });

      const first = reader.read({
        type: "site",
        id: siteIds[0]!,
        state: {},
        placement: identity(),
      });
      assert.equal(first.success, true);
      const axesReadsAfterFirst: number = axesReads;

      for (let i: number = 0; i < siteIds.length; ++i) {
        const id: string = siteIds[i]!;
        const sample = reader.read({
          type: "site",
          id,
          state: {},
          placement: identity(),
        });
        assert.equal(sample.success, true);
        assert.ok(sample.value);
        const expectedX: number = id.startsWith("step_")
          ? Number(id.slice(5)) * 0.5
          : base.model.affordances[i]!.frame.translation.x;
        assert.ok(Math.abs(sample.value.frame.translation.x - expectedX) < 1e-12);
      }

      const axesReadsAfterAll: number = axesReads;

      // Also verify O(1) part lookup across mesh reads at rest.
      for (let i: number = 0; i < count; ++i) {
        const meshSample = reader.read({
          type: "mesh",
          part: `pallet_${i}`,
          state: {},
        });
        assert.equal(meshSample.success, true);
        assert.ok(meshSample.value);
        assert.ok(meshSample.value.mesh.positions.length > 0);
      }

      return {
        affordanceIdReads,
        partIdReads,
        axesReadsAfterFirst,
        axesReadsAfterAll,
      };
    };

    const m500 = measure(500);
    const m1000 = measure(1000);

    // Zero additional joint-axis evaluations after the first cached rest read.
    assert.equal(m500.axesReadsAfterAll, m500.axesReadsAfterFirst);
    assert.equal(m1000.axesReadsAfterAll, m1000.axesReadsAfterFirst);
    // Preparation + S+1 site lookups scale linearly (ratio ~2.0, never quadratic ~4.0).
    assert.ok(
      m1000.affordanceIdReads <= 2.2 * m500.affordanceIdReads,
      `expected linear affordance reads: ${m500.affordanceIdReads} -> ${m1000.affordanceIdReads}`,
    );
    // Part indexing + S mesh lookups scale linearly.
    assert.ok(
      m1000.partIdReads <= 2.2 * m500.partIdReads,
      `expected linear part reads: ${m500.partIdReads} -> ${m1000.partIdReads}`,
    );
  });

  test("preserves exact parity, mutation isolation, non-empty state semantics, missing-site findings, and rest coupling findings", (): void => {
    const record: IModelRecord = buildWalkwayRecord(4);
    const issues: ModelIssues = new ModelIssues();
    const reader: IAutoMovieModelReader = modelReader(
      record,
      {
        tables: ["site", "state", "pose", "mesh"],
        sites: ["step_0", "missing_a", "step_0", "missing_b", "missing_a", "step_1"],
      },
      issues,
    );

    // Exact duplicate + missing-site finding order and first-occurrence indices.
    assert.deepEqual(
      issues.errors.map((e) => [e.producer, e.kind, e.segments, e.value]),
      [
        ["model.prepare", "reference", ["sites"], null],
        ["model.prepare", "reference", ["sites", 1], "missing_a"],
        ["model.prepare", "reference", ["sites", 3], "missing_b"],
      ],
    );
    assert.ok(issues.errors[1]!.reason.includes("step_0, step_1, step_2, step_3"));

    // Rest cache matches explicit zero state and isolates returned clones from caller mutation.
    const restSite = reader.read({
      type: "site",
      id: "step_1",
      state: {},
      placement: identity(),
    });
    const explicitZeroSite = reader.read({
      type: "site",
      id: "step_1",
      state: { travel_0: [0] },
      placement: identity(),
    });
    assert.equal(restSite.success, true);
    assert.equal(explicitZeroSite.success, true);
    assert.deepEqual(restSite.value, explicitZeroSite.value);

    // Mutating returned samples never corrupts subsequent cached rest reads.
    restSite.value!.frame.translation.x = 999;
    const restPose = reader.read({ type: "pose", state: {} });
    assert.equal(restPose.success, true);
    const mutableTravel1: number[] = restPose.value!.state.travel_1 as number[];
    mutableTravel1[0] = 42;
    const step1Affordance: IAutoMovieModelPlace | undefined =
      restPose.value!.affordances.find((a) => a.id === "step_1");
    assert.ok(step1Affordance);
    step1Affordance.frame.translation.x = -999;

    const restSiteAgain = reader.read({
      type: "site",
      id: "step_1",
      state: {},
      placement: identity(),
    });
    assert.equal(restSiteAgain.success, true);
    assert.ok(Math.abs(restSiteAgain.value!.frame.translation.x - 0.5) < 1e-12);
    const restStateAgain = reader.read({ type: "state", state: {} });
    assert.equal(restStateAgain.success, true);
    assert.equal(restStateAgain.value!.state.travel_1![0], 0);

    // Non-empty states move joints and report invalid coordinates accurately.
    const movedSite = reader.read({
      type: "site",
      id: "step_1",
      state: { travel_1: [0.25] },
      placement: identity(),
    });
    assert.equal(movedSite.success, true);
    assert.ok(Math.abs(movedSite.value!.frame.translation.x - 0.75) < 1e-12);

    const invalidState = reader.read({
      type: "site",
      id: "step_1",
      state: { unknown_joint: [1] },
      placement: identity(),
    });
    assert.equal(invalidState.success, false);
    assert.ok(
      invalidState.errors.some((e) => e.reason.includes("Invalid coordinates for unknown_joint")),
    );

    // Rest-state coupling findings replay on every cached empty-state read.
    const coupledRecord: IModelRecord = {
      ...record,
      laws: [
        {
          id: "travel_1",
          reversible: false,
          terms: [
            {
              type: "table",
              id: "travel_0",
              table: [
                { leader: 1, follower: 0.2 },
                { leader: 2, follower: 0.4 },
              ],
            },
          ],
        },
      ],
    };
    const coupledReader: IAutoMovieModelReader = modelReader(coupledRecord, {
      tables: ["state", "site"],
      sites: ["step_1"],
    });
    const firstCoupled = coupledReader.read({
      type: "site",
      id: "step_1",
      state: {},
      placement: identity(),
    });
    const secondCoupled = coupledReader.read({
      type: "site",
      id: "step_1",
      state: {},
      placement: identity(),
    });
    assert.equal(firstCoupled.success, false);
    assert.equal(secondCoupled.success, false);
    assert.deepEqual(secondCoupled.errors, firstCoupled.errors);
    assert.ok(
      firstCoupled.errors.some((e) => e.reason.includes("No transmission interval on travel_0")),
    );
    assert.ok(Math.abs(secondCoupled.value!.frame.translation.x - 0.7) < 1e-12);
  });

  test("places the kept drawings in every pose and every reposed model without a copy", (): void => {
    const record: IModelRecord = buildWalkwayRecord(2);
    const kept = record.model.parts.map(({ geometry }) => geometry);
    const reader: IAutoMovieModelReader = modelReader(record, { tables: ["pose", "repose"], sites: [] });
    const reads: readonly (readonly IAutoMovieModelPart[])[] = [0, 0.3, 0.6].map((travel) => {
      const sample = reader.read({ type: "pose", state: { travel_0: [travel] } });
      assert.ok(sample.success);
      const { parts } = sample.value;
      assert.ok(Math.abs(parts[0]!.transform!.translation.x - travel) < 1e-12);
      return parts;
    });
    const reposed = reader.read({ type: "repose", contacts: {} });
    assert.ok(reposed.success);
    for (const parts of [...reads, reposed.value.model.parts])
      parts.forEach(({ geometry }, i) => assert.equal(geometry, kept[i]));
  });

  test("looks through a kept drawing once, however often its poses are read", (): void => {
    const base: IModelRecord = buildWalkwayRecord(1);
    let walks: number = 0;
    const geometry: IAutoMovieModelPart["geometry"] = {
      type: "mesh",
      mesh: {
        get positions(): number[] {
          ++walks;
          return [0, 0, 0, 1, 0, 0, 0, 1, 0];
        },
        normals: null, uvs: null, indices: null, skin: null,
      },
    };
    const record: IModelRecord = {
      ...base,
      model: { ...base.model, parts: base.model.parts.map((part) => ({ ...part, geometry })) },
    };
    const reader: IAutoMovieModelReader = modelReader(record, { tables: ["pose", "repose"], sites: [] });
    for (const travel of [0, 0.3])
      assert.ok(reader.read({ type: "pose", state: { travel_0: [travel] } }).success);
    assert.ok(reader.read({ type: "repose", contacts: {} }).success);
    assert.equal(walks, 1);
  });

  test("resolves statedRig channels, periodic/oneWay/push couplings, freedoms, multi-form surfaces, line extents, and merged fill rooms", (): void => {
    const issues: ModelIssues = new ModelIssues();
    const record: IModelRecord = assembleModel(
      {
        id: "mechanisms",
        family: "mechanisms",
        name: "mechanisms",
        stands: false,
        dimensions: {},
        provenance: { models: {}, bands: {}, figures: {}, units: {} },
        parts: [
          {
            id: "limb",
            surface: "steel",
            shape: {
              type: "tube",
              segments: 6,
              stations: [
                { y: 0, outer: 0.05, inner: 0.03 },
                { y: 0.2, outer: 0.05, inner: 0.03 },
              ],
            },
          },
          {
            id: "drinkRoom",
            drawn: true,
            shape: {
              type: "tube",
              segments: 8,
              stations: [
                { y: 0, outer: 0.04 },
                { y: 0.1, outer: 0.04 },
                { y: 0.15, outer: 0.02 },
                { y: 0.2, outer: 0.02 },
              ],
            },
          },
          {
            id: "pallet",
            shape: { type: "box", width: 0.1, height: 0.05, depth: 0.1 },
          },
        ],
        connections: [],
        joints: [
          {
            id: "crank",
            kind: "hinge",
            at: { part: null },
            carries: [],
            travel: 360,
          },
          {
            id: "string",
            kind: "slider",
            at: { part: null },
            carries: [],
            travel: 0.2,
          },
          {
            id: "hammer",
            kind: "hinge",
            at: { part: null },
            carries: [],
            travel: 60,
          },
          {
            id: "cylinder",
            kind: "hinge",
            at: { part: null },
            carries: [],
            endless: true,
          },
        ],
        repeats: [
          {
            parts: ["pallet"],
            course: { type: "oval", lap: 2 + Math.PI, radius: 0.5, link: 0.1 },
            count: 6,
            travels: { id: "band", by: { of: "run" }, step: 1 },
          },
        ],
        lines: [
          {
            id: "spring",
            radius: 0.01,
            from: { part: null, offset: { y: 0 } },
            to: { part: null, offset: { y: 0.5 } },
          },
        ],
        outputs: [
          {
            channel: "filling",
            factor: 1,
            to: { type: "fill", part: "drinkRoom", share: 0.5, density: 1000 },
          },
        ],
        rig: {
          channels: [
            { id: "run", unit: "m", range: null, rest: 0 },
            { id: "filling", unit: "share", range: { least: -1, most: 1 }, rest: 0 },
          ],
          couplings: [
            {
              type: "sum",
              id: "stringPush",
              terms: [
                {
                  coordinate: { of: "string" },
                  factor: 1,
                  table: { rows: [{ at: 0, value: 0 }, { at: 0.2, value: 1 }] },
                },
                {
                  coordinate: { of: "crank" },
                  factor: -1,
                  table: { rows: [{ at: 0, value: 0 }, { at: 360, value: 1 }] },
                },
              ],
              range: { least: 0, most: 1 },
            },
            {
              type: "table",
              id: "cylinderHand",
              leader: { of: "hammer" },
              follower: { of: "cylinder" },
              rows: [
                { leader: 0, follower: 0 },
                { leader: 60, follower: 60 },
              ],
              oneWay: { toward: "greater", pitch: 60 },
            },
          ],
        },
        sites: [],
        materials: [],
        images: [],
        fragments: [],
        physics: { mass: 5, material: "steel" },
      },
      (shape: IAutoMovieModelShape, physical: boolean, index: number) =>
        issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]),
      issues,
    );
    assert.equal(issues.errors.length, 0);

    // 1. Multi-form part surface & friction resolve by logical element name.
    assert.equal(
      modelProduct(record, { type: "surface", part: "limb" }),
      "steel",
    );
    const fric = modelProduct(record, {
      type: "friction",
      part: "limb",
      against: "steel",
    }) as { readonly static: number; readonly kinetic: number };
    assert.equal(fric.static, 0.6);

    // 2. Multi-station drawn fill room merges to 1 compiled part and 1 output.
    assert.equal(record.scene.outputs?.length, 1);
    assert.equal(record.scene.outputs![0]!.to.type, "fill");
    assert.equal(
      record.scene.outputs![0]!.to.type === "fill"
        ? record.scene.outputs![0]!.to.part
        : "",
      "drinkRoom",
    );

    // 3. Freedoms exclude channel-driven repeat joints, pushedBy followers, and oneWay followers.
    const freedoms = modelProduct(record, { type: "freedoms" }) as Readonly<
      Record<string, number>
    >;
    assert.equal(freedoms.crank, 1);
    assert.equal(freedoms.hammer, 1);
    assert.equal(freedoms.string, 0);
    assert.equal(freedoms.cylinder, 0);
    for (const { id } of record.joints)
      if (id.startsWith("band")) assert.equal(freedoms[id], 0, id);

    // 4. Reader handles rig channels + periodic travel, oneWay, pushedBy, and named line extents.
    const reader: IAutoMovieModelReader = modelReader(record, {
      tables: ["state", "extent"],
      sites: [],
    });
    const pushed = reader.read({ type: "state", state: { crank: [180] } });
    assert.equal(pushed.success, true);
    assert.ok(Math.abs(pushed.value!.state.string![0]! - 0.1) < 1e-12);
    // Driving pushed follower alone fails; driving both at consistent values succeeds.
    assert.equal(
      reader.read({ type: "state", state: { string: [0.1] } }).success,
      false,
    );
    assert.equal(
      reader.read({ type: "state", state: { crank: [180], string: [0.1] } }).success,
      true,
    );

    const cocked = reader.read({ type: "state", state: { hammer: [60] } });
    assert.equal(cocked.success, true);
    assert.ok(Math.abs(cocked.value!.state.cylinder![0]! - 60) < 1e-12);

    const ran = reader.read({ type: "state", state: { run: [6] } });
    assert.equal(ran.success, true);
    assert.ok(Math.abs(ran.value!.state["band0-turn"]![0]! - 360) < 1e-9);

    const springExtent = reader.read({
      type: "extent",
      parts: ["spring"],
      state: {},
      along: { x: 0, y: 1, z: 0 },
    });
    assert.equal(springExtent.success, true);
    assert.ok(Math.abs(springExtent.value!.min) < 1e-9);
    assert.ok(Math.abs(springExtent.value!.max - 0.5) < 1e-9);
    const springSolidExtent = reader.read({
      type: "extent",
      geometry: "solids",
      parts: ["spring"],
      state: {},
      along: { x: 0, y: 1, z: 0 },
    });
    assert.equal(springSolidExtent.success, false);
    assert.ok(
      springSolidExtent.errors.some((e) =>
        e.reason.includes("Missing collider on spring"),
      ),
    );
  });

  test("modelCavity poses only the requested cavity site instead of all model affordances", () => {
    const count: number = 12;
    const parts: IAutoMovieModelElement[] = [];
    const connections: IAutoMovieModelConnection[] = [];
    const joints: IAutoMovieModelJoint[] = [];
    const sites: IAutoMovieModelSite<string>[] = [];
    for (let i: number = 0; i < count; ++i) {
      parts.push({ id: `p_${i}`, shape: { type: "box", width: 0.4, height: 0.4, depth: 0.4 } });
      connections.push({ parent: { part: null, offset: { x: i } }, child: { part: `p_${i}` } });
      joints.push({ id: `j_${i}`, kind: "slider", at: { part: null }, carries: [`p_${i}`], travel: 1 });
      sites.push({ id: `cav_${i}`, at: { part: `p_${i}` }, width: 0.4, depth: 0.4, height: 0.4 });
    }
    const issues = new ModelIssues();
    const record: IModelRecord = assembleModel(
      {
        id: "cavities", family: "cavities", name: "cavities", stands: false,
        dimensions: {}, provenance: { models: {}, bands: {}, figures: {}, units: {} },
        parts, connections, joints, sites, materials: [], images: [], fragments: [], lines: [], physics: null,
      },
      (shape, physical, index) => issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]),
      issues,
    );
    assert.deepEqual(issues.errors, []);
    const state: IAutoMovieModelReader.IState = Object.fromEntries(
      Array.from({ length: count }, (_, i) => [`j_${i}`, [i === 0 ? 0.25 : 0]]),
    );
    const basePose = poseModel(record)(state);
    let fullAffordancesRead: number = 0;
    const trackedPose = {
      ...basePose,
      site: basePose.site,
      get affordances(): IAutoMovieModelPlace[] {
        ++fullAffordancesRead;
        return basePose.affordances;
      },
    };
    const sample = modelCavity(
      record,
      prepareModelCores(record),
      trackedPose,
      state,
      {
        type: "cavity",
        id: "cav_0",
        state,
        transfer: null,
        load: {
          id: "item",
          pose: { position: { x: 0, y: 0.1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          shapes: [{
            kind: "box",
            id: "box",
            material: "wood",
            halfExtents: { x: 0.05, y: 0.05, z: 0.05 },
            transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          }],
        },
      },
      new ModelIssues(),
    );
    assert.equal(sample.type, "cavity");
    // Room reports the remaining clearance beside and above the load.
    assert.equal(sample.room.width, 0.4 / 2 - 0.05);
    assert.equal(sample.room.depth, 0.4 / 2 - 0.05);
    assert.equal(sample.room.height, 0.4 - (0.1 + 0.05));
    // Old modelCavity read posed.affordances.find, eagerly posing all 12 sites;
    // resolving via posed.site(index) avoids touching posed.affordances (0 reads).
    assert.equal(fullAffordancesRead, 0, `expected 0 full affordances reads, got ${fullAffordancesRead}`);
  });

  test("modelDirection and posedPoint resolve single sites and parts lazily via posed.site and posed.part", (): void => {
    const count: number = 12;
    const parts: IAutoMovieModelElement[] = [];
    const connections: IAutoMovieModelConnection[] = [];
    const joints: IAutoMovieModelJoint[] = [];
    const sites: IAutoMovieModelSite<string>[] = [];
    for (let i: number = 0; i < count; ++i) {
      parts.push({ id: `p_${i}`, shape: { type: "box", width: 0.4, height: 0.4, depth: 0.4 } });
      connections.push({ parent: { part: null, offset: { x: i } }, child: { part: `p_${i}` } });
      joints.push({ id: `j_${i}`, kind: "slider", at: { part: null }, carries: [`p_${i}`], travel: 1 });
      sites.push({ id: `s_${i}`, at: { part: `p_${i}` } });
    }
    const issues: ModelIssues = new ModelIssues();
    const record = assembleModel(
      {
        id: "lazy-dir", family: "lazy-dir", name: "lazy-dir", stands: false,
        dimensions: {}, provenance: { models: {}, bands: {}, figures: {}, units: {} },
        parts, connections, joints, sites, materials: [], images: [], fragments: [], lines: [], physics: null,
      },
      (shape, physical, index) => issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]),
      issues,
    );
    assert.deepEqual(issues.errors, []);
    const state: IAutoMovieModelReader.IState = Object.fromEntries(
      Array.from({ length: count }, (_, i) => [`j_${i}`, [i === 0 ? 0.3 : 0]]),
    );
    const basePose = poseModel(record)(state);
    let fullAffordancesRead: number = 0;
    let fullPartsRead: number = 0;
    const trackedPose = {
      ...basePose,
      site: basePose.site,
      part: basePose.part,
      get affordances(): IAutoMovieModelPlace[] {
        ++fullAffordancesRead;
        return basePose.affordances;
      },
      get parts(): IAutoMovieModelPart[] {
        ++fullPartsRead;
        return basePose.parts;
      },
    };
    const siteSet: ReadonlySet<string> = new Set(sites.map((s) => s.id));
    const dir = modelDirection(record, trackedPose, siteSet, {
      type: "direction",
      state,
      from: { site: "s_0", axis: "y" },
      to: { from: { part: "p_0" }, to: { site: "s_1" } },
    });
    assert.equal(dir.type, "direction");
    assert.deepEqual(dir.unit, { x: 0, y: 1, z: 0 });
    assert.equal(dir.angleDegrees, 90);
    // The slide leaves 0.7 metre to the second site along +X. Lifting
    // the target by one metre makes a stale rest placement observable.
    const raised = modelDirection(record, trackedPose, siteSet, {
      type: "direction", state, from: { site: "s_0", axis: "y" },
      to: { from: { part: "p_0" }, to: { at: { x: 1, y: 1 } } },
    });
    assert.ok(raised.angleDegrees !== null);
    assert.ok(Math.abs(raised.angleDegrees - Math.atan(0.7) * 180 / Math.PI) < 1e-10);
    assert.equal(fullAffordancesRead, 0, `expected 0 full affordances reads, got ${fullAffordancesRead}`);
    assert.equal(fullPartsRead, 0, `expected 0 full parts reads, got ${fullPartsRead}`);
  });

  test("solids, extent and crossings select named parts before posing unrelated links", (): void => {
    for (const count of [8, 16]) {
      const walkway: IModelRecord = buildWalkwayRecord(count);
      // A part without a solid would leave nothing to pose for the question about solids.
      const base: IModelRecord = {
        ...walkway,
        solids: Object.fromEntries(walkway.model.parts.map(({ id }) => [id, [{
          kind: "sphere" as const, id, material: "wood", radius: 0.1,
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        }]])),
      };
      const posedIds: Set<string> = new Set();
      const tracked: IModelRecord = {
        ...base,
        links: new Proxy(base.links, {
          get(target, prop, receiver) {
            if (typeof prop === "string") posedIds.add(prop);
            return Reflect.get(target, prop, receiver);
          },
        }),
      };
      const expectedReader = modelReader(base, { tables: ["solids", "extent", "crossings"], sites: [] });
      const trackedReader = modelReader(tracked, { tables: ["solids", "extent", "crossings"], sites: [] });
      const moved = { travel_0: [0.25] };

      const expectedOne = expectedReader.read({ type: "solids", state: moved, parts: ["pallet_0"] });
      const actualOne = trackedReader.read({ type: "solids", state: moved, parts: ["pallet_0"] });
      assert.ok(expectedOne.success && actualOne.success);
      assert.deepEqual(actualOne.value, expectedOne.value);
      assert.deepEqual([...posedIds], ["pallet_0"]);

      const expectedExtent = expectedReader.read({
        type: "extent", state: moved, parts: ["pallet_0"], along: { x: 1, y: 0, z: 0 },
      });
      const actualExtent = trackedReader.read({
        type: "extent", state: moved, parts: ["pallet_0"], along: { x: 1, y: 0, z: 0 },
      });
      assert.ok(expectedExtent.success && actualExtent.success);
      assert.deepEqual(actualExtent.value, expectedExtent.value);
      assert.deepEqual([...posedIds], ["pallet_0"]);

      // Positive control: requesting a second part poses exactly both parts, leaving 2..N-1 untouched.
      const expectedTwo = expectedReader.read({ type: "solids", state: moved, parts: ["pallet_0", "pallet_1"] });
      const actualTwo = trackedReader.read({ type: "solids", state: moved, parts: ["pallet_0", "pallet_1"] });
      assert.ok(expectedTwo.success && actualTwo.success);
      assert.deepEqual(actualTwo.value, expectedTwo.value);
      assert.deepEqual([...posedIds].sort(compareCodeUnits), ["pallet_0", "pallet_1"]);
    }
  });

  test("reuses sparse posed parts and sites across repeated queries at the same non-rest batch state", (): void => {
    const base: IModelRecord = buildWalkwayRecord(8);
    let linkReads: number = 0;
    let siteRidesReads: number = 0;
    const tracked: IModelRecord = {
      ...base,
      model: {
        ...base.model,
        affordances: base.model.affordances.map((site) =>
          site.id === "step_0"
            ? {
                ...site,
                get rides(): string | undefined {
                  ++siteRidesReads;
                  return site.rides;
                },
              }
            : site,
        ),
      },
      links: new Proxy(base.links, {
        get(target, prop, receiver) {
          if (typeof prop === "string") ++linkReads;
          return Reflect.get(target, prop, receiver);
        },
      }),
    };
    const reader = modelReader(tracked, { tables: ["solids", "extent", "site"], sites: ["step_0"] });
    const moved = { travel_0: [0.25] };
    const results = reader.batch([
      { type: "solids", state: moved, parts: ["pallet_0"] },
      { type: "extent", state: moved, parts: ["pallet_0"], along: { x: 1, y: 0, z: 0 } },
      { type: "solids", state: moved, parts: ["pallet_0"] },
      { type: "site", state: moved, id: "step_0", placement: identity() },
      { type: "site", state: moved, id: "step_0", placement: identity() },
    ]);
    for (const r of results) assert.ok(r.success);
    // Caching sparse part/site reads poses pallet_0 once (1 link read across 3 part queries)
    // and step_0 once (2 rides reads = 1 deltaOf + 1 spread in moveBase, vs 4 without caching).
    assert.equal(linkReads, 1, `expected 1 link read across 3 repeated part queries, got ${linkReads}`);
    assert.equal(siteRidesReads, 2, `expected 2 site rides reads (1 pose) across 2 repeated site queries, got ${siteRidesReads}`);

    // Positive control: a new batch poses pallet_0 + pallet_1 once each (2 link reads) and step_0 once (2 rides reads).
    linkReads = 0;
    siteRidesReads = 0;
    const twoResults = reader.batch([
      { type: "solids", state: moved, parts: ["pallet_0", "pallet_1"] },
      { type: "extent", state: moved, parts: ["pallet_0", "pallet_1"], along: { x: 1, y: 0, z: 0 } },
      { type: "site", state: moved, id: "step_0", placement: identity() },
    ]);
    for (const r of twoResults) assert.ok(r.success);
    assert.equal(linkReads, 2, `expected 2 link reads for 2 parts across 2 queries, got ${linkReads}`);
    assert.equal(siteRidesReads, 2, `expected 2 site rides reads (1 pose) in positive control, got ${siteRidesReads}`);
  });

  test("preserves partial bicubic atlas mesh and findings without aborting batch siblings, while refusing incomplete crossing proofs", (): void => {
    const controls = Array.from({ length: 16 }, (_: unknown, i: number) => ({
      x: (i % 4) / 3,
      y: Math.floor(i / 4) / 3,
      z: 0,
    }));
    const second: number[] = [];
    for (let row: number = 0; row < 4; ++row)
      for (let column: number = 0; column < 4; ++column) {
        if (column === 0) second.push(4 * row + 3);
        else {
          second.push(controls.length);
          controls.push({ x: 1 + column / 3, y: row / 3, z: 0 });
        }
      }
    const base: IModelRecord = suppliedModel({
      id: "atlas-mix",
      name: "atlas-mix",
      origin: "generated",
      asset: null,
      parts: [
        {
          id: "partial",
          name: "partial",
          material: null,
          attachedBone: null,
          geometry: {
            type: "bicubic-atlas",
            topologyDomain: "generic-plane",
            controls,
            patches: [
              { id: "plane", controlIds: Array.from({ length: 16 }, (_: unknown, i: number) => i) },
              { id: "second", controlIds: second },
            ],
            tolerance: 0.001,
            maxCells: 16,
            maxVertices: 5,
          },
          transform: identity(),
        },
        {
          id: "clean",
          name: "clean",
          material: null,
          attachedBone: null,
          geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } },
          transform: identity(),
        },
      ],
      materials: [],
      body: null,
      affordances: [],
    });
    const reader = modelReader(base, { tables: ["mesh", "crossings"], sites: [] });
    const [firstPartial, cleanMesh, crossingProof, secondPartial] = reader.batch([
      { type: "mesh", part: "partial", state: {} },
      { type: "mesh", part: "clean", state: {} },
      {
        type: "crossings",
        parts: ["partial"],
        state: {},
        from: { at: { x: 0.5, y: 0.5, z: -1 } },
        to: { at: { x: 0.5, y: 0.5, z: 1 } },
      },
      { type: "mesh", part: "partial", state: {} },
    ] as const);
    assert.equal(firstPartial.success, false);
    assert.ok(firstPartial.value !== null && firstPartial.value.type === "mesh" && firstPartial.value.mesh.positions.length > 0);
    assert.ok(firstPartial.errors.length > 0);
    // Clean sibling in the same batch is unaffected.
    assert.equal(cleanMesh.success, true);
    assert.ok(cleanMesh.value.type === "mesh" && cleanMesh.value.mesh.positions.length > 0);
    // Crossing proof refuses incomplete geometry with value: null rather than claiming 0 crossings.
    assert.equal(crossingProof.success, false);
    assert.equal(crossingProof.value, null);
    assert.ok(crossingProof.errors.length > 0);
    // Cached geometry replays the same findings on repeat reads.
    assert.equal(secondPartial.success, false);
    assert.ok(secondPartial.value !== null);
    assert.equal(secondPartial.errors.length, firstPartial.errors.length);
  });

  test("batch resolves each distinct immutable nonempty state once across singleton solids and pose while guarding mutable callbacks and invalid states", (): void => {
    function buildDoorRecord(partCount: number): IModelRecord {
      const parts: IAutoMovieModelElement[] = [];
      const connections: IAutoMovieModelConnection[] = [];
      const carried: string[] = [];
      for (let i: number = 0; i < partCount; ++i) {
        const partId: string = `leaf_${i}`;
        carried.push(partId);
        parts.push({
          id: partId,
          shape: { type: "box", width: 0.1, height: 0.2, depth: 0.05 },
        });
        connections.push({
          parent: { part: null, offset: { x: 0.2 + i * 0.1, y: 0.5, z: 0 } },
          child: { part: partId },
        });
      }
      const input: IModelInput = {
        id: `door_${partCount}`,
        family: "door",
        name: "door",
        stands: false,
        dimensions: {},
        provenance: { models: {}, bands: {}, figures: {}, units: {} },
        parts,
        connections,
        joints: [
          {
            id: "hinge",
            kind: "hinge",
            at: { part: null },
            carries: carried,
            travel: 90,
          },
        ],
        sites: [
          {
            id: "threshold",
            at: { part: "leaf_0", align: { y: "max" } },
            width: 0.4,
            depth: 0.2,
          },
        ],
        materials: [],
        images: [],
        fragments: [],
        lines: [],
        physics: { mass: 10, material: "wood" },
      };
      const issues: ModelIssues = new ModelIssues();
      const record: IModelRecord = assembleModel(
        input,
        (shape: IAutoMovieModelShape, physical: boolean, index: number) =>
          issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]),
        issues,
      );
      assert.equal(issues.errors.length, 0);
      assert.equal(Object.keys(record.solids).length, partCount);
      return record;
    }

    function countRecord(base: IModelRecord) {
      let rangeReads: number = 0;
      let unitReads: number = 0;
      let channelReads: number = 0;
      let homeReads: number = 0;
      const joint = base.joints[0]!;
      const axis = joint.axes[0]!;
      const countedAxis = {
        direction: axis.direction,
        get home() {
          ++homeReads;
          return axis.home;
        },
        get channel() {
          ++channelReads;
          return axis.channel;
        },
        get unit() {
          ++unitReads;
          return axis.unit;
        },
        get range() {
          ++rangeReads;
          return axis.range;
        },
      };
      const record: IModelRecord = {
        ...base,
        joints: [{ ...joint, axes: [countedAxis] }],
      };
      return {
        record,
        reset() {
          rangeReads = 0;
          unitReads = 0;
          channelReads = 0;
          homeReads = 0;
        },
        counts: () => ({ rangeReads, unitReads, channelReads, homeReads }),
      };
    }

    for (const partCount of [8, 16]) {
      const base: IModelRecord = buildDoorRecord(partCount);
      const partIds: readonly string[] = Array.from({ length: partCount }, (_, i) => `leaf_${i}`);
      const oracle = modelReader(base, { tables: ["solids", "pose", "state"], sites: [] });
      const { record, reset, counts } = countRecord(base);
      const reader = modelReader(record, { tables: ["solids", "pose", "state"], sites: [] });

      for (const withPose of [false, true]) {
        const shared: IAutoMovieModelReader.IState = { hinge: [45] };
        reset();
        const reads = reader.batch([
          ...partIds.map((part) => ({ type: "solids" as const, state: shared, parts: [part] })),
          ...(withPose ? [{ type: "pose" as const, state: shared }] : []),
        ]);
        assert.equal(counts().rangeReads, 2, `P=${partCount} G=${withPose ? 1 : 0}: expected 1 state resolution (2 range reads), got ${counts().rangeReads}`);
        assert.equal(counts().unitReads, 1, `P=${partCount} G=${withPose ? 1 : 0}: expected 1 pose, got ${counts().unitReads}`);
        for (let i: number = 0; i < partCount; ++i)
          assert.deepEqual(reads[i], oracle.read({ type: "solids", state: { hinge: [45] }, parts: [partIds[i]!] }));
        if (withPose)
          assert.deepEqual(reads[partCount], oracle.read({ type: "pose", state: { hinge: [45] } }));

        // Distinct equal state objects in the same batch also share one resolution and one pose.
        reset();
        const copiedReads = reader.batch([
          ...partIds.map((part) => ({ type: "solids" as const, state: { hinge: [45] }, parts: [part] })),
          ...(withPose ? [{ type: "pose" as const, state: { hinge: [45] } }] : []),
        ]);
        assert.equal(counts().rangeReads, 2);
        assert.equal(counts().unitReads, 1);
        assert.deepEqual(copiedReads, reads);
      }

      // Two distinct states in one batch resolve twice and pose twice.
      reset();
      const mixed = reader.batch([
        ...partIds.slice(0, partCount / 2).map((part) => ({ type: "solids" as const, state: { hinge: [30] }, parts: [part] })),
        ...partIds.slice(partCount / 2).map((part) => ({ type: "solids" as const, state: { hinge: [60] }, parts: [part] })),
      ]);
      assert.equal(counts().rangeReads, 4);
      assert.equal(counts().unitReads, 2);
      for (let i: number = 0; i < partCount; ++i)
        assert.deepEqual(
          mixed[i],
          oracle.read({ type: "solids", state: { hinge: [i < partCount / 2 ? 30 : 60] }, parts: [partIds[i]!] }),
        );

      // Invalid out-of-range state resolves once and preserves every sibling's error and partial solids.
      reset();
      const outOfRange = reader.batch([
        ...partIds.map((part) => ({ type: "solids" as const, state: { hinge: [120] }, parts: [part] })),
        { type: "pose" as const, state: { hinge: [120] } },
      ]);
      assert.equal(counts().rangeReads, 2);
      assert.equal(counts().unitReads, 1);
      for (let i: number = 0; i < partCount; ++i) {
        assert.equal(outOfRange[i]!.success, false);
        assert.deepEqual(outOfRange[i], oracle.read({ type: "solids", state: { hinge: [120] }, parts: [partIds[i]!] }));
      }
      assert.deepEqual(outOfRange[partCount], oracle.read({ type: "pose", state: { hinge: [120] } }));

      // Overflowing coordinate that throws inside modelState resolves once and replays failure to all siblings.
      reset();
      const overflowing = reader.batch(
        partIds.map((part) => ({ type: "solids" as const, state: { hinge: [Infinity] }, parts: [part] })),
      );
      assert.equal(counts().channelReads, 1, `expected 1 state resolution before throw, got ${counts().channelReads}`);
      assert.equal(counts().unitReads, 0);
      for (let i: number = 0; i < partCount; ++i) {
        assert.equal(overflowing[i]!.success, false);
        assert.deepEqual(overflowing[i], oracle.read({ type: "solids", state: { hinge: [Infinity] }, parts: [partIds[i]!] }));
      }

      // Mutable getter on the same object reference must NEVER alias by identity.
      let angle: number = 15;
      const dynamic: IAutoMovieModelReader.IState = {
        get hinge() {
          angle += 15;
          return [angle];
        },
      };
      reset();
      const [firstDyn, secondDyn] = reader.batch([
        { type: "solids" as const, state: dynamic, parts: ["leaf_0"] },
        { type: "solids" as const, state: dynamic, parts: ["leaf_1"] },
      ]);
      assert.equal(counts().rangeReads, 4);
      assert.equal(counts().unitReads, 2);
      assert.deepEqual(firstDyn, oracle.read({ type: "solids", state: { hinge: [30] }, parts: ["leaf_0"] }));
      assert.deepEqual(secondDyn, oracle.read({ type: "solids", state: { hinge: [45] }, parts: ["leaf_1"] }));

      // Cross-batch mutation and undo: batch cache does not leak across separate batch calls.
      const mutable: { hinge: number[] } = { hinge: [45] };
      const initial = reader.batch([{ type: "solids" as const, state: mutable, parts: ["leaf_0"] }, { type: "solids" as const, state: mutable, parts: ["leaf_1"] }]);
      mutable.hinge[0] = 60;
      reset();
      const changed = reader.batch([{ type: "solids" as const, state: mutable, parts: ["leaf_0"] }, { type: "solids" as const, state: mutable, parts: ["leaf_1"] }]);
      assert.equal(counts().rangeReads, 2);
      assert.deepEqual(changed[0], oracle.read({ type: "solids", state: { hinge: [60] }, parts: ["leaf_0"] }));
      mutable.hinge[0] = 45;
      const undone = reader.batch([{ type: "solids" as const, state: mutable, parts: ["leaf_0"] }, { type: "solids" as const, state: mutable, parts: ["leaf_1"] }]);
      assert.deepEqual(undone, initial);

      // Own computed key "__proto__" must survive snapshot copying and preserve point/batch diagnostic parity.
      const protoState: IAutoMovieModelReader.IState = { ["__proto__"]: [1] };
      const protoOracle = oracle.read({ type: "solids", state: protoState, parts: ["leaf_0"] });
      assert.equal(protoOracle.success, false);
      assert.ok(protoOracle.errors.some((e) => e.reason === "Invalid coordinates for __proto__"));
      reset();
      const protoBatch = reader.batch(
        partIds.map((part) => ({ type: "solids" as const, state: { ["__proto__"]: [1] }, parts: [part] })),
      );
      assert.equal(counts().homeReads, 1);
      assert.equal(counts().unitReads, 0);
      for (let i: number = 0; i < partCount; ++i)
        assert.deepEqual(protoBatch[i], oracle.read({ type: "solids", state: { ["__proto__"]: [1] }, parts: [partIds[i]!] }));

      // Primitive malformed non-array states sharing the "!" key produce identical diagnostics to point reads.
      const malformedStates = [
        { hinge: undefined as unknown as readonly number[] },
        { hinge: "bad" as unknown as readonly number[] },
        { hinge: 42 as unknown as readonly number[] },
      ] as const;
      const expectedMalformed = oracle.read({ type: "solids", state: malformedStates[0], parts: ["leaf_0"] });
      assert.equal(expectedMalformed.success, false);
      assert.ok(expectedMalformed.errors.some((e) => e.reason === "Invalid coordinates for hinge"));
      reset();
      const malformedBatch = reader.batch(
        malformedStates.map((state) => ({ type: "solids" as const, state, parts: ["leaf_0"] })),
      );
      assert.equal(counts().homeReads, 1);
      assert.equal(counts().unitReads, 0);
      for (let i: number = 0; i < malformedStates.length; ++i) {
        const point = oracle.read({ type: "solids", state: malformedStates[i]!, parts: ["leaf_0"] });
        assert.deepEqual(point, expectedMalformed);
        assert.deepEqual(malformedBatch[i], point);
      }

      // Getter-bearing non-array objects bypass the snapshot cache rather than aliasing "!".
      let lengthReads: number = 0;
      const getterNonArray = {
        hinge: {
          get length(): number {
            ++lengthReads;
            return 1;
          },
        } as unknown as readonly number[],
      };
      const getterBatch = reader.batch([
        { type: "solids" as const, state: getterNonArray, parts: ["leaf_0"] },
        { type: "solids" as const, state: getterNonArray, parts: ["leaf_1"] },
      ]);
      assert.equal(lengthReads, 2);
      assert.deepEqual(getterBatch[0], oracle.read({ type: "solids", state: malformedStates[0], parts: ["leaf_0"] }));
      assert.deepEqual(getterBatch[1], oracle.read({ type: "solids", state: malformedStates[0], parts: ["leaf_1"] }));
    }
  });

  test("poseModel defers joint axis-angle preparation for unmoved joints across N=16 and N=32", (): void => {
    const directionReadsBySize: number[] = [];
    for (const jointCount of [16, 32]) {
      let directionReads: number = 0;
      const parts: IAutoMovieModelElement[] = [];
      const connections: IAutoMovieModelConnection[] = [];
      for (let i: number = 0; i < jointCount; ++i) {
        const partId: string = `leaf_${i}`;
        parts.push({
          id: partId,
          shape: { type: "box", width: 0.1, height: 0.2, depth: 0.05 },
        });
        connections.push({
          parent: { part: null, offset: { x: i, y: 0.5, z: 0 } },
          child: { part: partId },
        });
      }
      const issues: ModelIssues = new ModelIssues();
      const base: IModelRecord = assembleModel(
        {
          id: `multi_hinge_${jointCount}`,
          family: "door",
          name: "multi_hinge",
          stands: false,
          dimensions: {},
          provenance: { models: {}, bands: {}, figures: {}, units: {} },
          parts,
          connections,
          joints: [],
          sites: [],
          materials: [],
          images: [],
          fragments: [],
          lines: [],
          physics: { mass: 10, material: "wood" },
        },
        (shape: IAutoMovieModelShape, physical: boolean, index: number) =>
          issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]),
        issues,
      );
      assert.equal(issues.errors.length, 0);
      const joints: IModelRecord["joints"] = Array.from({ length: jointCount }, (_, i) => ({
        id: `hinge_${i}`,
        kind: "hinge" as const,
        parts: [`leaf_${i}`],
        parent: null,
        rest: {
          translation: { x: i, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        axes: [
          {
            channel: "turn",
            unit: "deg" as const,
            range: [-90, 90] as readonly [number, number],
            home: 0,
            get direction() {
              ++directionReads;
              return { x: 0, y: 1, z: 0 };
            },
          },
        ],
      }));
      const links: Record<string, string> = {};
      const restState: Record<string, readonly number[]> = {};
      for (let i: number = 0; i < jointCount; ++i) {
        links[`leaf_${i}`] = `hinge_${i}`;
        restState[`hinge_${i}`] = [0];
      }
      const record: IModelRecord = { ...base, joints, links };
      const pose = poseModel(record);
      // Preparation must not eagerly prepare axis-angle functions for unmoved joints.
      assert.equal(directionReads, 0);

      // Moving only hinge_0 prepares axis-angle only for hinge_0 (1 read regardless of N=16,32).
      const moved0 = pose({ ...restState, hinge_0: [45] });
      assert.ok(moved0.part!(0).transform !== null);
      directionReadsBySize.push(directionReads);
      assert.equal(directionReads, 1);

      // Repeated poses of hinge_0 reuse the cached axis-angle turn function (0 extra reads).
      const movedAgain = pose({ ...restState, hinge_0: [60] });
      assert.ok(movedAgain.part!(0).transform !== null);
      assert.equal(directionReads, 1);

      // Positive control: moving hinge_1 prepares hinge_1 once (1 -> 2), leaving 2..N-1 untouched.
      const movedTwo = pose({ ...restState, hinge_0: [45], hinge_1: [30] });
      assert.ok(movedTwo.part!(1).transform !== null);
      assert.equal(directionReads, 2);
    }
    assert.equal(directionReadsBySize[0], directionReadsBySize[1]);
  });
});
