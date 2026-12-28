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

function buildFixture(): IAutoMovieGeometryPartCompiled {
  const rootCopies: IAutoMoviePartCopy[] = Array.from({ length: 24 }, (_, i) => ({
    key: `r${i}`,
    frame: { xyz: [i * 0.2, 0, 0], xyzw: [0, 0, 0, 1] },
  }));
  const armCopies: IAutoMoviePartCopy[] = Array.from({ length: 12 }, (_, i) => ({
    key: `a${i}`,
    frame: { xyz: [0, i * 0.12, 0], xyzw: [0, 0, 0, 1] },
  }));
  const armAssembly: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "spine",
    uses: {
      spine: { part: boxLeaf(0.1) },
      ribs: { part: boxLeaf(0.08), copies: armCopies },
    },
    joins: {},
    ports: {
      base: { use: "spine", name: "base" },
      tip: { use: "spine", name: "top" },
    },
  };
  const rootAssembly: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "frame",
    uses: {
      frame: { part: boxLeaf(0.2) },
      posts: { part: boxLeaf(0.1), copies: rootCopies },
      arm: { part: armAssembly },
    },
    joins: {
      hinge: {
        type: "hinge",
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
  const made = AutoMovieGeometryModel.assemblePart({
    id: "reader-fixture",
    root: { part: rootAssembly },
  });
  assert.ok(made.success, JSON.stringify(made));
  return made.value;
}

describe("preparePartReader", () => {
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
});
