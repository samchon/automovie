import { nclose } from "@automovie/config";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieCompilerModel,
  IAutoMovieModelReader,
  IAutoMovieModelProducts,
  IAutoMoviePart,
  IAutoMoviePartModel,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "./index";
import { rebaseCompiledPart } from "./internal/session/part-model/rebaseCompiledPart";

const SOURCE: IAutoMovieCompilerModel.ISource = { target: "part-model", id: "lamp" };

/** An arm that a hub at its middle turns about +Y, with a point at its end. Its mass is 2 kg. */
const arm: IAutoMoviePart = {
  type: "leaf",
  element: { shape: { type: "box", width: 0.1, height: 0.02, depth: 0.02 }, weight: { type: "measured", kg: 2 } },
  ports: { hub: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
  sites: { tip: { frame: { xyz: [0.05, 0, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
};

/** An arm that rests at 30 degrees and a second one that follows it at half of its angle. */
const lamp: IAutoMoviePartModel = {
  type: "part-model",
  id: "lamp",
  root: {
    part: {
      type: "assembly",
      base: "foot",
      uses: {
        foot: {
          part: {
            type: "leaf",
            element: { shape: { type: "box", width: 0.4, height: 0.1, depth: 0.2 }, weight: { type: "measured", kg: 5 } },
            ports: {
              near: { frame: { xyz: [-0.1, 0.05, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
              far: { frame: { xyz: [0.1, 0.05, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
            },
          },
        },
        arm: { part: arm },
        echo: { part: arm },
      },
      joins: {
        lift: { type: "hinge", from: { use: "foot", name: "near" }, to: { use: "arm", name: "hub" }, range: [10, 80], home: 30 },
        follow: {
          type: "hinge", from: { use: "foot", name: "far" }, to: { use: "echo", name: "hub" }, range: [5, 40], home: 15, drive: "follower",
        },
      },
      sites: { tip: { use: "arm", name: "tip" }, echoTip: { use: "echo", name: "tip" } },
      rig: {
        couplings: [{
          type: "table", id: "half", leader: { of: "lift" }, follower: { of: "follow" },
          rows: [{ leader: 0, follower: 0 }, { leader: 80, follower: 40 }],
        }],
      },
    },
  },
};

/** Degrees by which a frame turns about +Y. */
function turnOf({ rotation }: IAutoMovieTransform): number {
  return 2 * Math.atan2(rotation.y, rotation.w) * (180 / Math.PI);
}

function posed(reader: IAutoMovieModelReader, state: IAutoMovieModelReader.IState): IAutoMovieModelReader.ISampleOf<{ type: "pose"; state: typeof state }> {
  const read = reader.read({ type: "pose", state });
  assert.ok(read.success, JSON.stringify(read.success ? null : read.errors));
  return read.value;
}

/**
 * 1. The publication of a part model has its joints, its masses and its sites.
 * 2. A state counts in the numbers of the declaration, and an omitted joint stands at its home.
 * 3. A follower goes along, and a value past a stop is told beside the pose.
 */
test("a part model is posed by the state of its joints", (): void => {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    assert.ok(compiler.parts.replace([lamp]).success);
    const published = compiler.model.compile(SOURCE);
    assert.ok(published.success, JSON.stringify(published.success ? null : published.errors));
    assert.ok(nclose(published.value.model.properties!.mass, 9, 1e-9));
    assert.deepEqual(Object.values(published.value.model.masses).sort(), [2, 2, 5]);

    const prepared = compiler.model.prepare(published.value, { tables: ["pose", "gap", "sweep", "solids"], sites: ["tip"] });
    assert.ok(prepared.success, JSON.stringify(prepared.success ? null : prepared.errors));
    const reader: IAutoMovieModelReader = prepared.value;
    assert.deepEqual(
      Object.fromEntries(reader.joints.map(({ id, axes: [axis] }) => [id, [axis!.home, axis!.range]])),
      { lift: [30, [10, 80]], follow: [15, [5, 40]] },
    );

    const rest = posed(reader, {});
    assert.deepEqual(rest.parts, published.value.model.parts);
    const place = (joint: string): string => reader.joints.find(({ id }) => id === joint)!.parts[0]!;
    for (const lift of [30, 70, 10]) {
      const pose = posed(reader, lift === 30 ? {} : { lift: [lift] });
      // Both ports of a join meet at its home, 30 and 15 degrees.
      for (const [joint, site, from, turn] of [["lift", "tip", -0.1, lift - 30], ["follow", "echoTip", 0.1, lift / 2 - 15]] as const) {
        const part = pose.parts.find(({ id }) => id === place(joint))!;
        assert.ok(nclose(turnOf(part.transform!), turn, 1e-9), `${joint} at ${lift}`);
        // A turn about +Y takes +X toward -Z.
        const { x, y, z } = pose.affordances.find(({ id }) => id === site)!.frame.translation;
        const angle: number = turn * (Math.PI / 180);
        assert.ok(nclose(x, from + 0.05 * Math.cos(angle), 1e-12), `${site} at ${lift}`);
        assert.ok(nclose(y, 0.05, 1e-12), `${site} at ${lift}`);
        assert.ok(nclose(z, -0.05 * Math.sin(angle), 1e-12), `${site} at ${lift}`);
      }
    }

    const past = reader.read({ type: "pose", state: { lift: [90] } });
    assert.ok(!past.success && past.value !== null);
    assert.ok(past.errors.some(({ kind, reason }) => kind === "range" && reason.includes("lift")), JSON.stringify(past.errors));
  } finally {
    compiler.close();
  }
});

/**
 * The arm swings from 10 to 80 degrees and lies along +X at its home of 30. A post of 1 cm
 * stands where its middle line comes at 60, so the side of the arm, 1 cm from that line, meets
 * the post some degrees before.
 */
test("the sweep of a part model counts from its declared angles", (): void => {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    assert.ok(compiler.parts.replace([lamp]).success);
    const prepared = compiler.model.prepare(SOURCE, { tables: ["sweep"], sites: [] });
    assert.ok(prepared.success, JSON.stringify(prepared.success ? null : prepared.errors));
    const [reach, angle, half]: readonly [number, number, number] = [0.04, (60 - 30) * (Math.PI / 180), 0.005];
    const met = prepared.value.read({
      type: "sweep", start: { lift: [10] }, end: { lift: [80] },
      obstacles: [{
        id: "post", kind: "sphere", radius: half, material: "wood",
        transform: {
          position: { x: -0.1 + reach * Math.cos(angle), y: 0.05, z: -reach * Math.sin(angle) },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      }],
    });
    assert.ok(met.success, JSON.stringify(met.success ? null : met.errors));
    // The middle line of the arm passes the post at the sum of both half widths.
    const contact: number = 60 - Math.asin((0.01 + half) / reach) * (180 / Math.PI);
    assert.ok(nclose(10 + 70 * met.value.phase!, contact, 1e-2), JSON.stringify(met.value));
  } finally {
    compiler.close();
  }
});

test("an installed lamp preserves scene and model projections through aliases, edits and close", () => {
  const runs: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) { if (type === "execute") runs.push(name); },
  });
  const aliased: IAutoMoviePartModel = {
    ...lamp, root: {
      ...lamp.root,
      slot: { names: { sites: { pointer: "tip", "tip#contact": "echoTip" } } },
    },
  };
  assert.ok(compiler.parts.replace([aliased]).success);
  const publication = compiler.model.compile(SOURCE);
  assert.ok(publication.success);
  const scene = compiler.model.product(publication.value, { type: "scene" });
  assert.ok(scene.success && scene.value.affordances);
  const request = { tables: ["pose"], sites: [] } as const;
  runs.length = 0;
  const standard = compiler.model.prepare(publication.value, request);
  const projected = compiler.model.prepare(publication.value, { ...request, poseAffordances: "scene" });
  assert.ok(standard.success && projected.success);
  const state = { lift: [70] };
  const model = posed(standard.value, state);
  const sample = posed(projected.value, state);
  assert.deepEqual(sample.parts, model.parts);
  assert.deepEqual(model.affordances.map(({ id }) => id), publication.value.model.affordances.map(({ id }) => id));
  assert.deepEqual(sample.affordances.map(({ id }) => id), scene.value.affordances.map(({ id }) => id));
  for (const [role, source] of [["pointer", "tip"], ["tip#contact", "echoTip"]]) {
    const target = sample.affordances.find(({ id }) => id === role);
    const original = model.affordances.find(({ id }) => id === source);
    assert.ok(target && original);
    assert.deepEqual(target.frame, original.frame);
  }
  assert.deepEqual(runs.filter((name) => /mass/i.test(name)), []);
  assert.ok(compiler.parts.update(lamp).success);
  const current = compiler.model.prepare(SOURCE, { ...request, poseAffordances: "scene" });
  assert.ok(current.success);
  assert.ok(!posed(current.value, state).affordances.some(({ id }) => id === "pointer"));
  assert.deepEqual(posed(projected.value, state), sample);
  compiler.close();
  assert.deepEqual(posed(standard.value, state), model);
  assert.deepEqual(posed(projected.value, state), sample);
});

test("a rotated receiver moves the fixed frame, deferred mass and both hinges exactly once", () => {
  assert.ok(lamp.root.part.type === "assembly");
  const assembly = lamp.root.part;
  const foot = assembly.uses.foot!;
  assert.ok(foot.part.type === "leaf");
  const mounted: IAutoMoviePartModel = {
    ...lamp,
    root: {
      part: {
        ...assembly,
        uses: { ...assembly.uses, foot: { ...foot, part: {
          ...foot.part,
          ports: {
            ...foot.part.ports,
            socket: {
              frame: { xyz: [0.1, 0, 0], xyzw: [0, 0, Math.SQRT1_2, Math.SQRT1_2] },
              accepts: "both",
            },
          },
        } } },
        ports: { socket: { use: "foot", name: "socket" }, near: { use: "foot", name: "near" } },
      },
      slot: {
        prior: [{ demand: { mount: "seat" }, names: { ports: { seat: "near" } } }],
        demand: { mount: "seat" }, names: { ports: { seat: "socket" } },
      },
    },
  };
  // Translating by -0.1 along X and undoing the quarter turn gives (y, 0.1-x, z).
  function check(actual: readonly number[], expected: readonly number[]) {
    assert.equal(actual.length, expected.length);
    expected.forEach((value, i) => assert.ok(nclose(actual[i]!, value, 1e-12), JSON.stringify({ actual, expected })));
  }
  const raw = AutoMovieGeometryModel.assemblePart({ id: "lamp", root: { part: mounted.root.part } });
  assert.ok(raw.success);
  const original = raw.value;
  assert.equal(original.model.parts, original.scene.parts);
  const rebased = rebaseCompiledPart(original, original.ports.socket!);
  assert.equal(rebased.model.parts, rebased.scene.parts);
  assert.notEqual(rebased.model.parts, original.model.parts);
  assert.equal(rebased.features.length, 3);
  for (const feature of rebased.features) {
    const part = rebased.scene.parts.find(({ id }) => id === feature.partId);
    assert.equal(feature.frame, part?.transform);
  }
  assert.equal(rebased.linkFrames[original.rootLink], original.linkFrames[original.rootLink]);
  assert.equal(rebased.sites.tip!.frame, original.sites.tip!.frame);
  assert.equal(rebased.ports.near!.frame, rebased.ports.near!.restFrame);
  assert.deepEqual(original.ports.near!.restFrame.translation, { x: -0.1, y: 0.05, z: 0 });
  using compiler = new AutoMovieCompiler();
  assert.ok(compiler.parts.replace([mounted]).success);
  const staged = compiler.parts.stage({
    bodies: { lamp: "lamp" }, body: "lamp", seconds: 1, request: { ports: ["near", "seat"], controls: [] },
    statements: [{
      type: "group", id: "hold", statements: [
        { type: "instant", id: "begin", at: { type: "second", second: 0 } },
        { type: "instant", id: "end", at: { type: "second", second: 1 } },
      ],
    }],
  });
  assert.ok(staged.success, JSON.stringify(staged.success ? [] : staged.errors));
  try {
    for (const second of [1, 0, 1]) {
      const read = staged.value.sample(second);
      assert.ok(read.success);
      check(read.value.ports.near!.xyz, [0.05, 0.2, 0]);
      check(read.value.ports.seat!.xyz, [0, 0, 0]);
    }
  } finally {
    staged.value.close();
  }
  const sample = () => {
    const features = compiler.model.product(SOURCE, { type: "features" });
    assert.ok(features.success && features.value);
    assert.equal(features.value.length, 3);
    for (const rawFeature of original.features) {
      const feature: IAutoMovieModelProducts.IFeature | undefined =
        features.value.find(({ partId }) => partId === rawFeature.partId);
      assert.ok(feature);
      const { x, y, z } = rawFeature.frame.translation;
      const actual = feature.frame.translation;
      check([actual.x, actual.y, actual.z], [y, 0.1 - x, z]);
      assert.deepEqual(feature.source, rawFeature.source);
    }
    const ready = compiler.parts.prepare("lamp", { ports: ["near", "seat"], controls: [] });
    assert.ok(ready.success);
    try {
      const pose = ready.value.pose({});
      assert.ok(pose.success);
      check(pose.value.ports.near!.xyz, [0.05, 0.2, 0]);
      check(pose.value.ports.seat!.xyz, [0, 0, 0]);
    } finally {
      ready.value.close();
    }
    const properties = compiler.model.product(SOURCE, { type: "properties" });
    assert.ok(properties.success && properties.value);
    const { mass, centerOfMass } = properties.value;
    check([mass, centerOfMass.x, centerOfMass.y, centerOfMass.z], [9, 0.2 / 9, 0.1, 0]);
    const prepared = compiler.model.prepare(SOURCE, { tables: ["pose"], sites: ["tip", "echoTip"] });
    assert.ok(prepared.success);
    return prepared.value;
  };
  const first = sample();
  const warm = sample();
  assert.ok(compiler.parts.update(lamp).success);
  const plain = compiler.model.product(SOURCE, { type: "properties" });
  assert.ok(plain.success && plain.value);
  check([plain.value.centerOfMass.x, plain.value.centerOfMass.y], [0, 0.2 / 9]);
  assert.ok(compiler.parts.update(mounted).success);
  const undo = sample();
  compiler.close();
  for (const reader of [first, warm, undo]) {
    for (const lift of [70, 30, 10, 70]) {
      const pose = posed(reader, { lift: [lift] });
      for (const [name, offset, degrees] of [["tip", 0.2, lift - 30], ["echoTip", 0, (lift - 30) / 2]] as const) {
        const { x, y, z } = pose.affordances.find(({ id }) => id === name)!.frame.translation;
        const angle = degrees * Math.PI / 180;
        check([x, y, z], [0.05, offset - 0.05 * Math.cos(angle), -0.05 * Math.sin(angle)]);
      }
    }
  }
});

test("cold scene preparation preserves a moving joint under a physical alias without requesting mass", () => {
  const runs: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe(event) { if (event.type === "execute") runs.push(event.name); },
  });
  const aliases = { lift: "tip", "lift#1": "echoTip", ghost: "follow", ["__proto__"]: "tip" };
  const installed = { ...lamp, root: { ...lamp.root, slot: { names: { sites: aliases } } } };
  assert.ok(compiler.parts.replace([installed]).success);
  const request = { tables: ["pose"], sites: [], poseAffordances: "scene" } as const;
  const scene = compiler.model.prepare(SOURCE, request);
  assert.ok(scene.success);
  assert.ok(runs.includes("partModel.bind"));
  const sample = (degrees: number) => {
    const pose = posed(scene.value, { lift: [degrees] });
    const rows = pose.affordances;
    assert.equal(new Set(rows.map(({ id }) => id)).size, rows.length);
    assert.ok(!rows.some(({ id }) => id === "ghost"));
    const find = (name: string) => rows.find(({ id }) => id === name)!;
    const moving = find("lift#2");
    assert.ok(moving);
    assert.deepEqual(find("lift").frame, find("tip").frame);
    assert.deepEqual(find("__proto__").frame, find("tip").frame);
    assert.deepEqual(find("lift#1").frame, find("echoTip").frame);
    const angle = (degrees - 30) * Math.PI / 180;
    assert.ok(nclose(find("lift").frame.translation.z, -0.05 * Math.sin(angle), 1e-12));
    return pose;
  };
  const home = sample(30);
  const turned = sample(70);
  assert.notDeepEqual(turned.parts, home.parts);
  assert.deepEqual(runs.filter((name) => /mass/i.test(name)), []);
  assert.ok(compiler.parts.update(lamp).success);
  const plain = compiler.model.prepare(SOURCE, request);
  assert.ok(plain.success);
  assert.ok(!posed(plain.value, {}).affordances.some(({ id }) => id === "lift#2"));
  assert.ok(compiler.parts.update(installed).success);
  const restored = compiler.model.prepare(SOURCE, request);
  assert.ok(restored.success);
  assert.deepEqual(posed(restored.value, { lift: [70] }), turned);
  compiler.close();
  assert.deepEqual(sample(30), home);
});
