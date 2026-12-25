import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelPart,
  IAutoMovieModelPlace,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieModelShape,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { modelForms } from "../model-form/modelForms";
import { identity } from "../rigid-transforms/transform/identity";
import { digestTestContent } from "../test/model/digestTestContent";
import type { IModelInput } from "./IModelInput";
import type { IModelRecord } from "./IModelRecord";
import { ModelIssues } from "./ModelIssues";
import { assembleModel } from "./assembleModel";
import { modelReader } from "./modelReader";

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
    digestTestContent,
    issues,
  );
  assert.equal(issues.errors.length, 0);
  return record;
}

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
});
