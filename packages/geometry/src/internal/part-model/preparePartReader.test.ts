import type {
  IAutoMovieMetaball,
  IAutoMovieModelRepeat,
  IAutoMoviePartAssembly,
  IAutoMoviePartCopy,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMetaball } from "../../geometry/surface/AutoMovieGeometryMetaball";
import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { IAutoMovieGeometryPartPoseReader } from "../../model/IAutoMovieGeometryPartPoseReader";
import { buildMeshQueryHierarchy } from "../mesh-query-hierarchy/buildMeshQueryHierarchy";
import type { IMetaballFrontier } from "../metaball/IMetaballFrontier";
import type { IMetaballSupport } from "../metaball/IMetaballSupport";
import { extractMetaball } from "../metaball/extractMetaball";
import { modelForms } from "../model-form/modelForms";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { assembleModel } from "../model-runtime/assembleModel";
import { courseStations } from "../model-runtime/courseStations";
import { modelCourse } from "../model-runtime/modelCourse";
import { thinnestFace } from "../sheet-mesh/thinnestFace";

const port = (x: number, y: number, z: number): IAutoMoviePartPort => ({
  frame: { xyz: [x, y, z], xyzw: [0, 0, 0, 1] },
  accepts: "both",
});

const boxLeaf = (w: number): IAutoMoviePartLeaf => ({
  type: "leaf",
  element: {
    shape: { type: "box", width: w, height: 0.1, depth: 0.1 },
    color: "#808080",
    roughness: 0.5,
    weight: { type: "measured", kg: 0.5 },
  },
  ports: { base: port(0, 0, 0), top: port(0, 0.1, 0) },
});

function fixturePart(count: number, ribs: number, kind: "hinge" | "slide", density?: number): IAutoMoviePartAssembly {
  const rootCopies: IAutoMoviePartCopy[] = Array.from({ length: count }, (_, i) => ({
    key: `r${i}`,
    frame: { xyz: [i * 0.2, 0, 0], xyzw: [0, 0, 0, 1] },
  }));
  const armCopies: IAutoMoviePartCopy[] = Array.from({ length: ribs }, (_, i) => ({
    key: `a${i}`,
    frame: { xyz: [0, i * 0.12, 0], xyzw: [0, 0, 0, 1] },
  }));
  const rib = boxLeaf(0.08);
  const armAssembly: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "spine",
    uses: {
      spine: { part: boxLeaf(0.1) },
      ribs: { part: density === undefined ? rib : {
        ...rib, element: { ...rib.element, shape: { type: "box", width: 0.125, height: 0.125, depth: 0.125 },
          weight: { type: "density", kgPerM3: density } },
      }, copies: armCopies },
    },
    joins: {},
    ports: {
      base: { use: "spine", name: "base" },
      tip: { use: "spine", name: "top" },
    },
  };
  return {
    type: "assembly",
    base: "frame",
    uses: {
      frame: { part: boxLeaf(0.2) },
      posts: { part: boxLeaf(0.1), copies: rootCopies },
      arm: { part: armAssembly },
    },
    joins: {
      hinge: {
        type: kind,
        from: { use: "frame", name: "top" },
        to: { use: "arm", name: "base" },
        range: [0, 90],
      },
    },
    rig: {
      channels: [
        { id: "c0", unit: "1", range: { least: 0, most: 1 }, rest: 0 },
        { id: "c1", unit: "1", range: { least: 0, most: 1 }, rest: 0 },
      ],
    },
    ports: {
      tip: { use: "arm", name: "tip" },
    },
    controls: {
      hinge: { joint: "hinge" },
      c0: { channel: "c0" },
    },
  };
}

function buildFixture(): IAutoMovieGeometryPartCompiled {
  const rootAssembly = fixturePart(24, 12, "hinge");
  const made = AutoMovieGeometryModel.assemblePart({
    id: "reader-fixture",
    root: { part: rootAssembly },
  });
  assert.ok(made.success, JSON.stringify(made));
  return made.value;
}

describe("preparePartReader", () => {
  for (const kind of ["hinge", "slide"] as const)
    for (const n of [8, 16])
      test(`Retain joint inertia and skip unused fill and primitive matter calculations for ${kind} and ${n} rows`, () => {
        for (const density of [512, 1024, 512]) {
          let builds = 0;
          const part = fixturePart(n, n, kind, density);
          const child = AutoMovieGeometryModel.assemblePart({
            id: "stock", root: { part }, mass: "omit",
            formsOf: (input) => {
              ++builds;
              return AutoMovieGeometryModel.buildForms(input);
            },
          });
          assert.ok(child.success && child.value.deferredMass);
          // Widths 0.2, 0.1 and 0.125 have distinct geometry. Only the weights changed.
          assert.equal(builds, 3);
          const rows = child.value.deferredMass;
          assert.equal(rows.length, 2 * n + 2);
          const samples = rows.map(() => ({ center: 0, rotation: 0 }));
          const deferredMass = rows.map((item, i) => ({
            ...item,
            localCom: {
              ...item.localCom,
              get x() { ++samples[i]!.center; return item.localCom.x; },
            },
            localInertiaRotation: {
              ...item.localInertiaRotation,
              get x() { ++samples[i]!.rotation; return item.localInertiaRotation.x; },
            },
          }));
          const input = {
            id: "reference",
            root: { part: { type: "reference", target: "part-model", id: "stock" } },
          } as const;
          const pending = AutoMovieGeometryModel.assemblePart({
            ...input, mass: "omit",
            resolveCompiled: () => ({ ...child.value, deferredMass }),
            formsOf: () => assert.fail("A resolved reference needs no second form"),
          });
          const published = AutoMovieGeometryModel.assemblePart({ ...input, resolveCompiled: () => child.value });
          assert.ok(pending.success && published.success);
          assert.deepEqual(pending.warnings, published.warnings);
          const request = { ports: ["tip"], controls: ["hinge", "c0"] };
          const reader = AutoMovieGeometryModel.preparePart(pending.value, request);
          const baseline = AutoMovieGeometryModel.preparePart(published.value, request);
          assert.ok(reader.success && baseline.success);
          assert.deepEqual(reader.value.pose({ hinge: 0 }), baseline.value.pose({ hinge: 0 }));
          for (const bad of ["missing", "c0"])
            assert.deepEqual(reader.value.driveInertia(bad), baseline.value.driveInertia(bad));
          // Only the magnitude checks in deferredPartIds may inspect either coordinate so far.
          for (const sample of samples) assert.deepEqual(sample, { center: 1, rotation: 1 });
          const expected = baseline.value.driveInertia("hinge");
          assert.ok(expected.success);
          assert.equal(expected.value.mass, 0.5 + n * density / 512);
          for (let i = 0; i < n; ++i)
            assert.deepEqual(reader.value.driveInertia("hinge"), expected);
          for (const [i, item] of rows.entries()) {
            const moving = item.link !== child.value.rootLink;
            const { center, rotation } = samples[i]!;
            // One quaternion-vector product uses x at most three times. One
            // Hamilton product uses x four times. A slide needs no tensor.
            if (!moving) assert.deepEqual(samples[i], { center: 1, rotation: 1 });
            else {
              assert.ok(center > 1 && center <= 4);
              if (kind === "slide") assert.equal(rotation, 1);
              else assert.ok(rotation > 1 && rotation <= 5);
            }
          }
          assert.deepEqual(AutoMovieGeometryModel.finishPartMass(pending.value), published.value);
        }
      });

  test("drive inertia visits each immutable subtree once on demand", () => {
    const compiled = buildFixture();
    const counts = [4, 8].map((n) => {
      let visits = 0;
      const linkChildren = new Proxy(compiled.linkChildren, {
        get(target, key, receiver) {
          ++visits;
          return Reflect.get(target, key, receiver);
        },
      });
      const made = AutoMovieGeometryModel.preparePart({ ...compiled, linkChildren }, { ports: [], controls: ["hinge"] });
      assert.ok(made.success);
      assert.equal(visits, 0);
      for (let i = 0; i < n; ++i) {
        const load: ReturnType<IAutoMovieGeometryPartPoseReader["driveInertia"]> =
          made.value.driveInertia("hinge");
        assert.ok(load.success);
        assert.equal(load.value.mass, 6.5);
        assert.ok(load.value.axisInertia > 0);
      }
      return visits;
    });
    assert.deepEqual(counts, [1, 1]);
  });

  test("reads part freedoms without touching solids or assembling another model", () => {
    const compiled = buildFixture();
    let reads: number = 0;
    const freedoms = AutoMovieGeometryModel.partFreedoms({
      ...compiled,
      get solids() {
        ++reads;
        return compiled.solids;
      },
    });
    assert.deepEqual(freedoms, { hinge: 1 });
    assert.equal(reads, 0);
  });

  test("caches link rest inverses, channel rest entries and link moments across repeated queries with equal results", () => {
    const compiled = buildFixture();
    let linkFrameReads: number = 0;
    let solidsKeysReads: number = 0;
    let channelKeysReads: number = 0;
    let momentKeysReads: number = 0;

    const tracked: IAutoMovieGeometryPartCompiled = {
      ...compiled,
      linkFrames: new Proxy(compiled.linkFrames, {
        get(target, prop, receiver) {
          linkFrameReads += 1;
          return Reflect.get(target, prop, receiver);
        },
      }),
      solids: new Proxy(compiled.solids, {
        ownKeys(target) {
          solidsKeysReads += 1;
          return Reflect.ownKeys(target);
        },
      }),
      channels: new Proxy(compiled.channels, {
        ownKeys(target) {
          channelKeysReads += 1;
          return Reflect.ownKeys(target);
        },
      }),
      moments: new Proxy(compiled.moments, {
        ownKeys(target) {
          momentKeysReads += 1;
          return Reflect.ownKeys(target);
        },
      }),
    };

    const baselineReader = AutoMovieGeometryModel.preparePart(compiled, {
      ports: ["tip"],
      controls: ["hinge", "c0"],
    });
    const trackedReader = AutoMovieGeometryModel.preparePart(tracked, {
      ports: ["tip"],
      controls: ["hinge", "c0"],
    });
    if (!baselineReader.success || !trackedReader.success) {
      assert.fail("Expected prepared readers to succeed.");
    }

    for (let i: number = 0; i < 8; ++i) {
      const angle: number = i * 10;
      const expectedPose: ReturnType<IAutoMovieGeometryPartPoseReader["pose"]> =
        baselineReader.value.pose({ hinge: angle, c0: 0.5 });
      const actualPose: ReturnType<IAutoMovieGeometryPartPoseReader["pose"]> =
        trackedReader.value.pose({ hinge: angle, c0: 0.5 });
      if (!expectedPose.success || !actualPose.success) {
        assert.fail("Expected poses to succeed.");
      }
      assert.deepEqual(actualPose.value, expectedPose.value);
      assert.equal(solidsKeysReads, i === 0 ? 0 : 1);

      const expectedSolids: ReturnType<IAutoMovieGeometryPartPoseReader["solids"]> =
        baselineReader.value.solids({ hinge: angle });
      const actualSolids: ReturnType<IAutoMovieGeometryPartPoseReader["solids"]> =
        trackedReader.value.solids({ hinge: angle });
      if (!expectedSolids.success || !actualSolids.success) {
        assert.fail("Expected solids to succeed.");
      }
      assert.deepEqual(actualSolids.value, expectedSolids.value);

      const expectedLoad: ReturnType<IAutoMovieGeometryPartPoseReader["driveInertia"]> =
        baselineReader.value.driveInertia("hinge");
      const actualLoad: ReturnType<IAutoMovieGeometryPartPoseReader["driveInertia"]> =
        trackedReader.value.driveInertia("hinge");
      if (!expectedLoad.success || !actualLoad.success) {
        assert.fail("Expected driveInertia to succeed.");
      }
      assert.deepEqual(actualLoad.value, expectedLoad.value);
    }

    // Independent analytic check: root solids stay fixed at rest and arm tip rotates by 90 deg about Y at (0, 0.1, 0).
    const at90 = trackedReader.value.solids({ hinge: 90 });
    if (!at90.success) assert.fail("Expected solids at 90 deg to succeed.");
    const rootPostRest = compiled.solids["posts[r1]:posts[r1]"]![0]!;
    const rootPostPosed = at90.value.find((s) => s.id === "posts[r1]:posts[r1]")!;
    assert.deepEqual(rootPostPosed.transform, rootPostRest.transform);
    const armSpinePosed = at90.value.find((s) => s.id === "arm:spine:spine")!;
    assert.ok(Math.abs(armSpinePosed.transform.rotation.y - Math.SQRT1_2) < 1e-12);
    assert.ok(Math.abs(armSpinePosed.transform.rotation.w - Math.SQRT1_2) < 1e-12);

    // Work-count guards: per-query hot paths never re-enumerate solids/channels/moments
    // or re-read rest linkFrames per part (old code: 304 linkFrame reads, 8 solids/moments
    // enumerations, 16 channel enumerations).
    assert.ok(
      solidsKeysReads <= 1,
      `expected <= 1 solids enumeration, got ${solidsKeysReads}`,
    );
    assert.ok(
      channelKeysReads <= 1,
      `expected <= 1 channel enumeration, got ${channelKeysReads}`,
    );
    assert.ok(
      momentKeysReads <= 1,
      `expected <= 1 moment enumeration, got ${momentKeysReads}`,
    );
    assert.ok(
      linkFrameReads <= 12,
      `expected <= 12 linkFrame reads (once per moving link at prepare + driveInertia), got ${linkFrameReads}`,
    );
  });

  test("compiles and evaluates only reachable coupling laws for requested ports and controls", () => {
    for (const branchCount of [8, 16]) {
      const uses: Record<string, { readonly part: IAutoMoviePartLeaf }> = {
        base: { part: boxLeaf(0.4) },
      };
      const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
      const ports: Record<string, { readonly use: string; readonly name: string }> = {};
      const controls: Record<string, { readonly joint: string }> = {};
      const couplings: NonNullable<NonNullable<IAutoMoviePartAssembly["rig"]>["couplings"]>[number][] = [];
      for (let i: number = 0; i < branchCount; ++i) {
        uses[`lead_${i}`] = { part: boxLeaf(0.1) };
        uses[`follow_${i}`] = { part: boxLeaf(0.1) };
        joins[`lead_${i}`] = {
          type: "hinge",
          from: { use: "base", name: "top" },
          to: { use: `lead_${i}`, name: "base" },
          range: [-90, 90],
        };
        joins[`follow_${i}`] = {
          type: "hinge",
          from: { use: `lead_${i}`, name: "top" },
          to: { use: `follow_${i}`, name: "base" },
          range: [-90, 90],
          drive: "follower",
        };
        ports[`tip_${i}`] = { use: `follow_${i}`, name: "top" };
        controls[`lead_${i}`] = { joint: `lead_${i}` };
        controls[`follow_${i}`] = { joint: `follow_${i}` };
        couplings.push({
          type: "table",
          id: `law_${i}`,
          leader: { of: `lead_${i}` },
          follower: { of: `follow_${i}` },
          rows: [
            { leader: -90, follower: -45 },
            { leader: 0, follower: 0 },
            { leader: 90, follower: 45 },
          ],
        });
      }
      const assembly: IAutoMoviePartAssembly = {
        type: "assembly",
        base: "base",
        uses,
        joins,
        ports,
        controls,
        rig: { couplings },
      };
      const made = AutoMovieGeometryModel.assemblePart({ id: `branches-${branchCount}`, root: { part: assembly } });
      assert.ok(made.success, JSON.stringify(made));
      assert.equal(made.value.laws.length, branchCount);

      const tableReads: number[] = new Array<number>(branchCount).fill(0);
      const wrapLaws = (counts: number[]): IAutoMovieGeometryPartCompiled => ({
        ...made.value,
        laws: made.value.laws.map((law, idx) => ({
          ...law,
          terms: law.terms.map((term) =>
            term.type === "table"
              ? {
                  ...term,
                  get table() {
                    counts[idx]! += 1;
                    return term.table;
                  },
                }
              : term,
          ),
        })),
      });
      const tracked: IAutoMovieGeometryPartCompiled = wrapLaws(tableReads);

      const baselineOne = AutoMovieGeometryModel.preparePart(made.value, {
        ports: ["tip_0"],
        controls: ["lead_0", "follow_0"],
      });
      const readerOne = AutoMovieGeometryModel.preparePart(tracked, {
        ports: ["tip_0"],
        controls: ["lead_0", "follow_0"],
      });
      assert.ok(baselineOne.success && readerOne.success);
      // Cold preparation must not compile unreachable laws.
      assert.deepEqual(tableReads, new Array<number>(branchCount).fill(0));

      for (const angle of [30, 60, 30]) {
        const expectedPose: ReturnType<IAutoMovieGeometryPartPoseReader["pose"]> =
          baselineOne.value.pose({ lead_0: angle });
        const actualPose: ReturnType<IAutoMovieGeometryPartPoseReader["pose"]> =
          readerOne.value.pose({ lead_0: angle });
        assert.ok(expectedPose.success && actualPose.success);
        assert.deepEqual(actualPose.value, expectedPose.value);
        assert.equal(actualPose.value.values.follow_0, angle / 2);
      }
      // Exactly branch 0's law was compiled once; unrelated branches remain untouched.
      assert.equal(tableReads[0], 1);
      assert.deepEqual(tableReads.slice(1), new Array<number>(branchCount - 1).fill(0));

      // linkFrame on branch 0 evaluates only branch 0's law, even when an unrelated branch is commanded.
      const expectedFrame = baselineOne.value.linkFrame("follow_0", { lead_0: 40, lead_1: 50 });
      const actualFrame = readerOne.value.linkFrame("follow_0", { lead_0: 40, lead_1: 50 });
      assert.deepEqual(actualFrame, expectedFrame);
      assert.deepEqual(tableReads.slice(1), new Array<number>(branchCount - 1).fill(0));

      // Positive control: adding branch 1 raises compiled laws from 1 to 2, still 0 for 2..N-1.
      const tableReadsTwo: number[] = new Array<number>(branchCount).fill(0);
      const trackedTwo: IAutoMovieGeometryPartCompiled = wrapLaws(tableReadsTwo);
      const readerTwo = AutoMovieGeometryModel.preparePart(trackedTwo, {
        ports: ["tip_0", "tip_1"],
        controls: ["lead_0", "lead_1", "follow_0", "follow_1"],
      });
      assert.ok(readerTwo.success);
      const posedTwo: ReturnType<IAutoMovieGeometryPartPoseReader["pose"]> =
        readerTwo.value.pose({ lead_0: 30, lead_1: 50 });
      assert.ok(posedTwo.success);
      assert.equal(posedTwo.value.values.follow_0, 15);
      assert.equal(posedTwo.value.values.follow_1, 25);
      assert.equal(tableReadsTwo[0], 1);
      assert.equal(tableReadsTwo[1], 1);
      assert.deepEqual(tableReadsTwo.slice(2), new Array<number>(branchCount - 2).fill(0));
    }
  });

  test("expands coupled latch gates in previous pose, skips unrelated preview laws, and reuses placed model moments", () => {
    const leafBlock = (ports: Readonly<Record<string, IAutoMoviePartPort>>): IAutoMoviePartLeaf => ({
      ...boxLeaf(0.1),
      ports,
    });
    // 1. Coupled latch gate: `lever` drives `gate` via ratio 1; latch keeps `door` locked unless `gate` in [1, 1].
    //    Also include an unrelated branch `other_lead -> other_follow` whose law must NOT be compiled when unused.
    const rootPart: IAutoMoviePartAssembly = {
      type: "assembly",
      base: "frame",
      uses: {
        frame: { part: leafBlock({ p0: port(0, 0, 0), p1: port(1, 0, 0), p2: port(2, 0, 0), p3: port(3, 0, 0) }) },
        door: { part: leafBlock({ pin: port(0, 0, 0) }) },
        lever: { part: leafBlock({ pin: port(0, 0, 0) }) },
        gate: { part: leafBlock({ pin: port(0, 0, 0) }) },
        other_lead: { part: leafBlock({ pin: port(0, 0, 0) }) },
        other_follow: { part: leafBlock({ pin: port(0, 0, 0) }) },
      },
      joins: {
        door: { type: "hinge", from: { use: "frame", name: "p0" }, to: { use: "door", name: "pin" }, range: [0, 90] },
        lever: { type: "slide", from: { use: "frame", name: "p1" }, to: { use: "lever", name: "pin" }, range: [0, 1] },
        gate: { type: "slide", from: { use: "frame", name: "p2" }, to: { use: "gate", name: "pin" }, range: [0, 1], drive: "follower" },
        other_lead: { type: "hinge", from: { use: "frame", name: "p3" }, to: { use: "other_lead", name: "pin" }, range: [0, 90] },
        other_follow: { type: "hinge", from: { use: "frame", name: "p3" }, to: { use: "other_follow", name: "pin" }, range: [0, 90], drive: "follower" },
      },
      controls: {
        door: { joint: "door" },
        lever: { joint: "lever" },
        gate: { joint: "gate" },
        other_lead: { joint: "other_lead" },
        other_follow: { joint: "other_follow" },
      },
      rig: {
        couplings: [
          {
            type: "table",
            id: "lever_gate",
            leader: { of: "lever" },
            follower: { of: "gate" },
            // At rest (lever=0), gate=1 (free); when lever=1, gate=0 (locked).
            rows: [{ leader: 0, follower: 1 }, { leader: 1, follower: 0 }],
          },
          {
            type: "table",
            id: "unrelated_law",
            leader: { of: "other_lead" },
            follower: { of: "other_follow" },
            rows: [{ leader: 0, follower: 0 }, { leader: 90, follower: 45 }],
          },
          {
            type: "latch",
            id: "door_lock",
            locked: { of: "door" },
            by: { of: "gate" },
            free: { least: 1, most: 1 },
          },
          {
            type: "latch",
            id: "unrelated_lock",
            locked: { of: "other_lead" },
            by: { of: "other_follow" },
            free: { least: 1, most: 1 },
          },
        ],
      },
    };
    const assembled = AutoMovieGeometryModel.assemblePart({ id: "latched", root: { part: rootPart }, mass: "omit" });
    assert.ok(assembled.success);

    let unrelatedLawReads: number = 0;
    let unrelatedLatchReads: number = 0;
    const tracked: IAutoMovieGeometryPartCompiled = {
      ...assembled.value,
      laws: assembled.value.laws.map((law) =>
        law.id === "other_follow"
          ? {
              ...law,
              terms: law.terms.map((term) =>
                term.type === "table"
                  ? { ...term, get table() { ++unrelatedLawReads; return term.table; } }
                  : term,
              ),
            }
          : law,
      ),
      latches: assembled.value.latches.map((latch) =>
        latch.locked === "other_lead"
          ? {
              ...latch,
              get by() {
                ++unrelatedLatchReads;
                return latch.by;
              },
            }
          : latch,
      ),
    };
    const reader = AutoMovieGeometryModel.preparePart(tracked, {
      ports: [],
      controls: ["door", "lever"],
    });
    assert.ok(reader.success);

    // Uncommanded rest pose `from = {}` has lever=0 -> coupled gate=1 (free), which must unlock `door`
    // even when `values` moves `lever: 1` (coupled gate=0, locked).
    const freedByRestFrom = reader.value.pose({ door: 45, lever: 1 }, {});
    assert.ok(freedByRestFrom.success, "expected coupled rest gate in from={} to unlock door");
    assert.equal(freedByRestFrom.value.values.door, 45);
    assert.equal(unrelatedLawReads, 0, `unrelated law read ${unrelatedLawReads} times`);
    assert.equal(unrelatedLatchReads, 0, `unrelated latch read ${unrelatedLatchReads} times`);

    // Coupled gate locked in both `from` (lever=1 -> gate=0) and `values` (lever=1 -> gate=0) refuses door movement.
    const lockedBoth = reader.value.pose({ door: 45, lever: 1 }, { door: 0, lever: 1 });
    assert.ok(!lockedBoth.success);
    assert.ok(lockedBoth.errors.some((e) => e.kind === "conflict"));
    assert.equal(unrelatedLawReads, 0);
    assert.equal(unrelatedLatchReads, 0);

    // Coupled gate freed in `values` (lever=0 -> gate=1) unlocks `door` even when locked in `from` (lever=1 -> gate=0).
    const freedByValues = reader.value.pose({ door: 45, lever: 0 }, { door: 0, lever: 1 });
    assert.ok(freedByValues.success);
    assert.equal(freedByValues.value.values.door, 45);
    assert.equal(unrelatedLawReads, 0);
    assert.equal(unrelatedLatchReads, 0);

    // 2. When `finishPartMass(..., "model")` has already placed `compiled.moments` (while retaining `deferredMass`),
    //    `driveInertia` must reuse `compiled.moments` without reading `compiled.deferredMass`.
    const modelFinished = AutoMovieGeometryModel.finishPartMass(assembled.value, "model");
    assert.ok(modelFinished.deferredMass !== undefined && Object.keys(modelFinished.moments).length > 0);
    let deferredReads: number = 0;
    const watchedMass: IAutoMovieGeometryPartCompiled = {
      ...modelFinished,
      get deferredMass() {
        ++deferredReads;
        return modelFinished.deferredMass;
      },
    };
    const loadReader = AutoMovieGeometryModel.preparePart(watchedMass, { ports: [], controls: ["door"] });
    assert.ok(loadReader.success);
    const load = loadReader.value.driveInertia("door");
    assert.ok(load.success && load.value.mass > 0);
    assert.equal(deferredReads, 0, `expected 0 deferredMass reads when compiled.moments already exists, got ${deferredReads}`);
  });

  test("preserves valid ports and controls on mixed requests, reports prior-state from errors and typed linkFrameResult", () => {
    const assembled = AutoMovieGeometryModel.assemblePart({
      id: "mixed-arm",
      root: { part: fixturePart(2, 2, "hinge") },
      mass: "omit",
    });
    assert.ok(assembled.success);
    const compiled = assembled.value;
    // Mixed request: valid "tip" port + unknown "typo" port yields a usable partial reader + bad index error.
    const mixed = AutoMovieGeometryModel.preparePart(compiled, {
      ports: ["tip", "typo"],
      controls: ["hinge"],
    });
    assert.equal(mixed.success, false);
    assert.ok(mixed.value !== null);
    assert.deepEqual(mixed.errors.map((e) => e.segments), [["ports", 1]]);
    const posed = mixed.value.pose({ hinge: 45 });
    assert.equal(posed.success, true);
    assert.ok(posed.value.ports.tip !== undefined);

    // Prior-state `from` error is carried under `["from", ...]` instead of discarded.
    const priorErr = mixed.value.pose({}, { missing: 1 });
    assert.equal(priorErr.success, false);
    assert.ok(priorErr.value !== null);
    assert.ok(priorErr.errors.some((e) => e.segments[0] === "from"));

    // Typed linkFrameResult reports coordinate errors alongside the transform and returns value: null for unknown link.
    const movingLink: string = compiled.joints[0]!.id;
    const badCoord = mixed.value.linkFrameResult(movingLink, { hinge: 999 });
    assert.equal(badCoord.success, false);
    assert.ok(badCoord.value !== null);
    assert.ok(badCoord.errors.length > 0);
    const missingLink = mixed.value.linkFrameResult("absent", {});
    assert.equal(missingLink.success, false);
    assert.equal(missingLink.value, null);
    assert.equal(missingLink.errors[0]!.kind, "reference");
  });

  test("Retain mesh frontiers and indexed path lengths under local edits", () => {
    // 1. Metaball frontier retention: editing one far ball among N vs 2N balls re-walks O(1) dirty tiles
    //    and matches fresh cold extraction bit-for-bit across edit, undo, and public AutoMovieGeometryMetaball.prepare.
    const tileCounts: number[] = [];
    for (const n of [8, 16]) {
      const makeSupports = (editedRadius: number): IMetaballSupport[] =>
        Array.from({ length: n }, (_, i): IMetaballSupport => {
          const cx: number = i * 4;
          const r: number = i === n - 2 ? editedRadius : 1.0;
          return {
            id: `b${String(i).padStart(2, "0")}`,
            centre: [cx, 0, 0],
            low: [cx - r, -r, -r],
            high: [cx + r, r, r],
            radius: r,
            strength: 8,
            derivative: -48 / r,
          };
        });
      const initialSupports = makeSupports(1.0);
      let storedFrontier: IMetaballFrontier | undefined;
      let coldTiles: number = 0;
      const cold = extractMetaball(
        buildMeshQueryHierarchy(initialSupports),
        initialSupports,
        { spacing: 0.25 },
        {
          onStore: (f) => {
            storedFrontier = f;
          },
          onTileEvaluated: () => {
            ++coldTiles;
          },
        },
      );
      assert.ok(cold.success && storedFrontier !== undefined, JSON.stringify(cold));
      assert.ok(coldTiles > 0);

      // Local edit on an interior far ball only (same grid extent: radius 1.0 -> 0.92).
      const editedSupports = makeSupports(0.92);
      let editedTiles: number = 0;
      let editedFrontier: IMetaballFrontier | undefined;
      const incremental = extractMetaball(
        buildMeshQueryHierarchy(editedSupports),
        editedSupports,
        { spacing: 0.25 },
        {
          previous: storedFrontier,
          onStore: (f) => {
            editedFrontier = f;
          },
          onTileEvaluated: () => {
            ++editedTiles;
          },
        },
      );
      const freshEdited = extractMetaball(
        buildMeshQueryHierarchy(editedSupports),
        editedSupports,
        { spacing: 0.25 },
      );
      assert.ok(incremental.success && freshEdited.success, JSON.stringify({ incremental, freshEdited }));
      assert.deepEqual(incremental.value, freshEdited.value);
      assert.ok(
        editedTiles < coldTiles,
        `expected fewer dirty tiles (${editedTiles}) than cold (${coldTiles}) at n=${n}`,
      );
      tileCounts.push(editedTiles);

      // Undo back to initial radius using edited frontier matches original cold mesh bit-for-bit.
      const undone = extractMetaball(
        buildMeshQueryHierarchy(initialSupports),
        initialSupports,
        { spacing: 0.25 },
        { previous: editedFrontier },
      );
      assert.ok(undone.success);
      assert.deepEqual(undone.value, cold.value);
      // Fresh mutable outputs: mutating returned positions does not corrupt subsequent re-extracts.
      undone.value.positions[0] = 999;
      const reRead = extractMetaball(
        buildMeshQueryHierarchy(initialSupports),
        initialSupports,
        { spacing: 0.25 },
        { previous: storedFrontier },
      );
      assert.ok(reRead.success);
      assert.deepEqual(reRead.value, cold.value);
    }
    // Dirty tile work for editing one isolated ball is constant between N=8 and 2N=16.
    assert.equal(tileCounts[0], tileCounts[1], `expected constant O(1) dirty tile count across N/2N, got ${tileCounts.join(",")}`);

    // Public AutoMovieGeometryMetaball.prepare(edited, previous) parity + budgeted cold fallback.
    const baseModel: IAutoMovieMetaball = {
      version: 1,
      balls: [
        { id: "a", center: [0, 0, 0], radius: 1.0, strength: 8 },
        { id: "b", center: [4, 0, 0], radius: 1.0, strength: 8 },
        { id: "c", center: [8, 0, 0], radius: 1.0, strength: 8 },
      ],
    };
    const editedModel: IAutoMovieMetaball = {
      version: 1,
      balls: [
        { id: "a", center: [0, 0, 0], radius: 1.0, strength: 8 },
        { id: "b", center: [4, 0, 0], radius: 0.92, strength: 8 },
        { id: "c", center: [8, 0, 0], radius: 1.0, strength: 8 },
      ],
    };
    const p1 = AutoMovieGeometryMetaball.prepare(baseModel);
    const r1 = p1.extract({ spacing: 0.25 });
    const p2 = AutoMovieGeometryMetaball.prepare(editedModel, p1);
    const r2 = p2.extract({ spacing: 0.25 });
    const r2Cold = AutoMovieGeometryMetaball.prepare(editedModel).extract({ spacing: 0.25 });
    assert.ok(r1.success && r2.success && r2Cold.success);
    assert.deepEqual(r2.value, r2Cold.value);
    const budgeted = p2.extract({ spacing: 0.25, maxEvaluations: 1 });
    assert.equal(budgeted.success, false);
    assert.equal(budgeted.errors[0]!.type, "budget");

    // 2. Indexed route stations on closed/open paths + shared modelCourse across expandModel & makeTravels
    //    with nonzero floor shift (rootTransform) so raw pre-shift frames never leak into travel joints.
    const ovalSpec: IAutoMovieModelRepeat = {
      course: { type: "oval", lap: 4, radius: 0.5 },
      count: 8,
      travels: { id: "ride", by: { of: "drive" }, step: 1, closed: true },
    };
    const course = modelCourse(ovalSpec);
    assert.ok(course.path !== null);
    const stationsOf = courseStations(
      {
        path: course.path,
        closed: true,
        count: course.count,
        spacing: course.step,
        copyFrame: (i) => course.frame(i, () => ({ translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } })),
        frame: (at) => course.frameAt(at, () => ({ translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } })),
      },
      false,
    );
    for (let copy: number = 0; copy < course.count; ++copy) {
      const rows = stationsOf(copy);
      assert.equal(rows[0]!.steps, 0);
      assert.ok(rows.length >= 3);
      assert.ok(Math.abs(rows.at(-1)!.steps - course.path.length / course.step) <= 1e-12);
      for (let j: number = 1; j < rows.length; ++j)
        assert.ok(rows[j]!.steps > rows[j - 1]!.steps);
    }

    // Traveling repeat with nonzero floor shift (stands: true lowers part from y=0.5 to y=0.1):
    // reuse prepared course from expandModel without leaking pre-shift anchor frames to makeTravels.
    let repeatCourseReads: number = 0;
    const travelIssues = new ModelIssues();
    const assembledTravel = assembleModel(
      {
        id: "travel-oval",
        name: "travel-oval",
        family: "prop",
        stands: true,
        parts: [
          {
            id: "car",
            shape: { type: "box", width: 0.1, height: 0.2, depth: 0.1 },
            mass: 0.5,
            material: "steel",
          },
        ],
        materials: [
          {
            id: "steel",
            name: "steel",
            baseColor: { r: 0.6, g: 0.6, b: 0.6, a: 1, hex: "#999999" },
            roughness: 0.5,
            metallic: 0.2,
            emissive: null,
            opacity: 1,
            baseColorTexture: null,
          },
        ],
        connections: [],
        sites: [],
        joints: [],
        fragments: [],
        lines: [],
        images: [],
        outputs: [],
        fits: [],
        dimensions: {},
        provenance: { bands: {}, models: {}, figures: {}, units: {} },
        physics: { material: "steel" },
        rig: {
          channels: [{ id: "drive", unit: "1", range: { least: 0, most: 8 }, rest: 0 }],
        },
        repeats: [
          {
            parts: ["car"],
            get course() {
              ++repeatCourseReads;
              return { type: "oval" as const, lap: 2, radius: 0.25 };
            },
            count: 4,
            at: { part: null, offset: { x: 0, y: 0.5, z: 0 } },
            travels: { id: "ride", by: { of: "drive" }, step: 1, closed: true },
          },
        ],
      },
      (shape, physical) => modelForms({ shape, physical }).value ?? [],
      travelIssues,
    );
    assert.equal(travelIssues.errors.length, 0, JSON.stringify(travelIssues.errors));
    // expandModel builds modelCourse once; makeTravels reuses layout.courses without rebuilding modelCourse.
    assert.ok(repeatCourseReads <= 3, `expected shared course without duplicate build, got ${repeatCourseReads} reads`);
    // Floor standing lowered y from 0.5 down to 0.1 (half box height); travel joint rest must match shifted part y.
    const car0Part = assembledTravel.scene.parts.find((p) => p.id === "car-0");
    assert.ok(car0Part !== undefined && car0Part.transform !== null);
    assert.ok(Math.abs(car0Part.transform.translation.y - 0.1) < 1e-6);
    const ride0Joint = assembledTravel.joints.find((j) => j.id.startsWith("ride0"));
    assert.ok(ride0Joint !== undefined);
    assert.ok(Math.abs(ride0Joint.rest.translation.y - 0.1) < 1e-6);

    // 3. Scalar thinnestFace search matches exact box thickness without per-face allocations.
    const thin = thinnestFace({
      id: "panel",
      kind: "box",
      material: "wood",
      halfExtents: { x: 0.5, y: 0.01, z: 0.25 },
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    assert.ok(thin !== null);
    assert.ok(Math.abs(thin.thickness - 0.02) < 1e-12);
    assert.equal(
      thinnestFace({
        id: "ball",
        kind: "sphere",
        material: "wood",
        radius: 0.1,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      }),
      null,
    );
  });

  test("memoizes active law plans and skips unmoved branches across repeated poses and solids", () => {
    const movedLinkFrameReads: number[] = [];
    for (const branchCount of [16, 32]) {
      const uses: Record<string, { readonly part: IAutoMoviePartLeaf }> = {
        base: { part: boxLeaf(0.4) },
      };
      const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
      const ports: Record<string, { readonly use: string; readonly name: string }> = {};
      const controls: Record<string, { readonly joint: string }> = {};
      const couplings: NonNullable<NonNullable<IAutoMoviePartAssembly["rig"]>["couplings"]>[number][] = [];
      for (let i: number = 0; i < branchCount; ++i) {
        uses[`lead_${i}`] = { part: boxLeaf(0.1) };
        uses[`follow_${i}`] = { part: boxLeaf(0.1) };
        joins[`lead_${i}`] = {
          type: i % 2 === 0 ? "hinge" : "slide",
          from: { use: "base", name: "top" },
          to: { use: `lead_${i}`, name: "base" },
          range: i % 2 === 0 ? [-90, 90] : [-0.5, 0.5],
        };
        joins[`follow_${i}`] = {
          type: "hinge",
          from: { use: `lead_${i}`, name: "top" },
          to: { use: `follow_${i}`, name: "base" },
          range: [-90, 90],
          drive: "follower",
        };
        ports[`tip_${i}`] = { use: `follow_${i}`, name: "top" };
        controls[`lead_${i}`] = { joint: `lead_${i}` };
        controls[`follow_${i}`] = { joint: `follow_${i}` };
        couplings.push({
          type: "table",
          id: `law_${i}`,
          leader: { of: `lead_${i}` },
          follower: { of: `follow_${i}` },
          rows: [
            { leader: -90, follower: -45 },
            { leader: 0, follower: 0 },
            { leader: 90, follower: 45 },
          ],
        });
      }
      const assembly: IAutoMoviePartAssembly = {
        type: "assembly",
        base: "base",
        uses,
        joins,
        ports,
        controls,
        rig: { couplings },
      };
      const made = AutoMovieGeometryModel.assemblePart({
        id: `sparse-branches-${branchCount}`,
        root: { part: assembly },
        mass: "omit",
      });
      assert.ok(made.success, JSON.stringify(made));

      let lawTermReads: number = 0;
      let linkFrameReads: number = 0;
      const tracked: IAutoMovieGeometryPartCompiled = {
        ...made.value,
        laws: made.value.laws.map((law) => ({
          ...law,
          get terms() {
            ++lawTermReads;
            return law.terms;
          },
        })),
        linkFrames: new Proxy(made.value.linkFrames, {
          get(target, prop, receiver) {
            ++linkFrameReads;
            return Reflect.get(target, prop, receiver);
          },
        }),
      };

      const allPorts: string[] = Array.from({ length: branchCount }, (_, i) => `tip_${i}`);
      const allControls: string[] = Array.from({ length: branchCount }, (_, i) => `lead_${i}`);
      const reader = AutoMovieGeometryModel.preparePart(tracked, {
        ports: allPorts,
        controls: allControls,
      });
      assert.ok(reader.success);

      // Frame 0 primes the active-law plan and unmoved rest port frames.
      const restPose = reader.value.pose({ lead_0: 0 });
      assert.ok(restPose.success);
      const readsAfterWarmup: number = lawTermReads;
      assert.equal(linkFrameReads, 0);

      // Repeated frames with the same commanded control key reuse the cached active-law plan
      // and never re-traverse the coupling graph.
      for (let frame: number = 1; frame <= 16; ++frame) {
        const angle: number = frame * 5;
        const posed: ReturnType<IAutoMovieGeometryPartPoseReader["pose"]> =
          reader.value.pose({ lead_0: angle });
        assert.ok(posed.success);
        // Independent analytic verification: lead_0 rotates by `angle` and coupled follow_0 by `angle/2`,
        // yielding total Y rotation of 1.5 * angle degrees.
        const totalHalfRad: number = ((1.5 * angle) * Math.PI) / 360;
        assert.ok(Math.abs(posed.value.ports.tip_0!.xyzw[1] - Math.sin(totalHalfRad)) < 1e-12);
        assert.ok(Math.abs(posed.value.ports.tip_0!.xyzw[3] - Math.cos(totalHalfRad)) < 1e-12);
        // Unmoved branch ports remain bit-exact equal to rest.
        assert.deepEqual(posed.value.ports.tip_1, restPose.value.ports.tip_1);
      }
      assert.equal(
        lawTermReads,
        readsAfterWarmup,
        `expected 0 law-graph re-reads across 16 repeated frames for n=${branchCount}`,
      );

      // Undo back to 0 matches initial rest pose bit-for-bit and cold fresh reader.
      const undone = reader.value.pose({ lead_0: 0 });
      const cold = AutoMovieGeometryModel.preparePart(made.value, {
        ports: allPorts,
        controls: allControls,
      });
      assert.ok(undone.success && cold.success);
      assert.deepEqual(undone.value, restPose.value);
      assert.deepEqual(reader.value.pose({ lead_0: 60 }).value, cold.value.pose({ lead_0: 60 }).value);

      // Solids: moving only branch 0 reads linkFrames only for branch 0's 2 moving links (O(1) vs O(N)).
      linkFrameReads = 0;
      const solidsRest = reader.value.solids({});
      assert.ok(solidsRest.success);
      assert.equal(linkFrameReads, 0, "expected 0 linkFrame reads for rest solids");

      const solidsMoved0 = reader.value.solids({ lead_0: 45 });
      assert.ok(solidsMoved0.success);
      const branch0Reads: number = linkFrameReads;
      movedLinkFrameReads.push(branch0Reads);
      assert.equal(branch0Reads, 2, `expected 2 linkFrame reads for 1 moved 2-link branch, got ${branch0Reads}`);

      // Positive control: commanding slide branch 1 too adds only branch 1's 2 moving links (2 -> 4).
      const solidsMoved01 = reader.value.solids({ lead_0: 45, lead_1: 0.25 });
      assert.ok(solidsMoved01.success);
      assert.equal(linkFrameReads, 4);
      // Fresh cold solids parity on both hinge and slide branches.
      const coldSolids01 = cold.value.solids({ lead_0: 45, lead_1: 0.25 });
      assert.ok(coldSolids01.success);
      assert.deepEqual(solidsMoved01.value, coldSolids01.value);
    }
    assert.equal(
      movedLinkFrameReads[0],
      movedLinkFrameReads[1],
      `expected O(1) moved linkFrame reads across N=16,32, got ${movedLinkFrameReads.join(",")}`,
    );
  });
});
