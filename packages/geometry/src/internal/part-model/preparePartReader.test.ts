import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartCopy,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { IAutoMovieGeometryPartPoseReader } from "../../model/IAutoMovieGeometryPartPoseReader";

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
});
