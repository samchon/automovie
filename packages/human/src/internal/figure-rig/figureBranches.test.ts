import assert from "node:assert/strict";

import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigPoseOperations as Pose,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanBranch,
  IAutoMovieHumanInput,
  IAutoMovieRig,
  IAutoMovieRigSolidMesh,
  IAutoMovieVector3,
} from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanPreparedSkin as Skin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { garmentWearer } from "../garment-wearer/garmentWearer";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { createHumanTubeConstruction } from "../test/skin-rig/createHumanTubeConstruction";
import { admitFigureBranches } from "./admitFigureBranches";

const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const root = { position: origin, rotation: Q.identity() };
const turn = { id: "fold", direction: { x: 0, y: 1, z: 0 }, range: { least: -45, most: 80 } };

function ring(at: number, size: number, offset: number = 0): IAutoMovieHumanBranch.ISection {
  return { at, outline: [
    { x: offset + size, y: 0 }, { x: offset, y: size },
    { x: offset - size, y: 0 }, { x: offset, y: -size },
  ] };
}

const horn: IAutoMovieHumanBranch = {
  id: "crown", anchor: "head",
  frame: { position: { x: 0.04, y: 0.08, z: 0 }, rotation: Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90) },
  sections: [ring(0, 0.02), ring(0.05, 0.014, 0.008), ring(0.1, 0.001, 0.025)],
};
const tail: IAutoMovieHumanBranch = {
  id: "base", anchor: "hips", turns: [turn],
  frame: { position: { x: 0, y: 0, z: -0.09 }, rotation: Q.prepareAxisAngle(turn.direction)(180) },
  sections: [ring(0, 0.03), ring(0.08, 0.025, 0.01), ring(0.16, 0.02)],
};
const tip: IAutoMovieHumanBranch = {
  id: "tip", anchor: "base", turns: [turn],
  frame: { position: { x: 0, y: 0, z: 0.16 }, rotation: Q.identity() },
  sections: [ring(0, 0.02), ring(0.19, 0.004, -0.02)],
};
const wing: IAutoMovieHumanBranch = {
  id: "port", pair: "starboard", anchor: "chest",
  frame: { position: { x: 0.1, y: 0.1, z: -0.08 }, rotation: Q.prepareAxisAngle(turn.direction)(90) },
  sections: [ring(0, 0.02), ring(0.3, 0.01)],
  membrane: { corner: 0, edge: [{ x: 0.13, y: 0 }, { x: 0.08, y: 0 }] },
  mass: { mass: 0.3, moments: { x: 0.002, y: 0.002, z: 0.001 },
    centre: { x: 0.01, y: 0, z: 0.14 }, products: { x: 0, y: 0.0001, z: 0 } },
  site: { ...root, position: { x: 0, y: 0, z: 0.3 } },
  turns: [turn],
};
const parts: readonly IAutoMovieHumanBranch[] = [{ ...horn, pair: "crest" }, tip, wing, tail];
const fins: readonly IAutoMovieHumanBranch[] = [
  { ...tip, anchor: "finL", id: "lastL", pair: "lastR" },
  { ...tail, anchor: "leftUpperArm", id: "finL", pair: "finR" },
];

function rigOf(compiler: AutoMovieCompiler, subject: IAutoMovieHumanInput): IAutoMovieRig {
  const result = compiler.model.product(subject, { type: "rig" });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

test.each(["smallMan", "averageMan"] as const)("branches follow the adapted rig of %s without changing standard channels", (name) => {
  const compiler = new AutoMovieCompiler();
  try {
    const { params: parameters, mass: massKg } = HUMAN_TEST_PEOPLE[name];
    const subject = { type: "human", id: "subject", parameters, massKg } as const;
    const base = rigOf(compiler, subject);
    const one = rigOf(compiler, { ...subject, branches: [horn] });
    assert.equal(one.links.length, base.links.length + 1);
    const rig = rigOf(compiler, { ...subject, branches: parts });
    assert.deepEqual(rigOf(compiler, { ...subject, branches: [...parts].reverse() }), rig);
    assert.deepEqual(rig.channels, base.channels);
    assert.deepEqual(rig.joints!.slice(0, base.joints!.length), base.joints);
    assert.deepEqual(rig.links.slice(0, base.links.length), base.links);
    assert.equal(rig.links.length, base.links.length + 6);
    assert.equal(rig.sites!.find(({ id }) => id === "branch/port/site")?.on.id, "branch/port");
    assert.ok(rig.symmetries![0]!.parts.some(({ from, to }) => from === "branch/crown" && to === "branch/crest"));
    assert.equal(rig.links.find(({ id }) => id === "branch/starboard")!.mass!.products.y, -0.0001);
    const poser = Pose.prepareRigPoser({ rig, root });
    const values = [
      { coordinate: { of: "head", axis: "twist" }, value: 19 },
      { coordinate: { of: "chest", axis: "flexion" }, value: 8 },
      { coordinate: { of: "leftUpperArm", axis: "y" }, value: -56 },
      { coordinate: { of: "leftUpperLeg", axis: "flexion" }, value: 38 },
    ];
    const placed = (active: Pose.IRigPoser, extra = 0) => new Map(Pose.linkBones(active.rig,
      active.pose({ root: null, values: [...values, ...extra ? ["base", "port", "starboard"].map((branch) => ({
        coordinate: { of: "branch/" + branch, axis: "fold" }, value: extra,
      })) : []] }).frames).map((bone) => [bone.bone, bone]));
    const before = placed(Pose.prepareRigPoser({ rig: base, root }));
    const after = placed(poser);
    const folded = placed(poser, 120);
    for (const [id, bone] of before) {
      assert.deepEqual(after.get(id), bone);
      assert.deepEqual(folded.get(id), bone);
    }
    for (const joint of rig.joints!.slice(base.joints!.length)) {
      const parent = folded.get(joint.parent)!;
      const expected = V.add(parent.worldPosition, Q.rotateVector(parent.worldRotation, joint.frame.position));
      assert.ok(V.distance(expected, folded.get(joint.child)!.worldPosition) < 1e-12);
    }
    assert.ok(V.distance(after.get("branch/tip")!.worldPosition, folded.get("branch/tip")!.worldPosition) > 0.1);
    const posed = poser.pose({ root: null, values: [{ coordinate: { of: "branch/port", axis: "fold" }, value: 120 }] });
    assert.equal(poser.valueOf({ of: "branch/port", axis: "fold" })!(posed), 80);
    const surfaces = (id: string) => rig.links.find((link) => link.id === id)!.solids as readonly IAutoMovieRigSolidMesh[];
    const left = surfaces("branch/port");
    const right = surfaces("branch/starboard");
    assert.deepEqual(left.map(({ closed }) => closed), [true, false]);
    left.forEach(({ positions, indices }, k) => {
      const other = right[k]!;
      for (let i = 0; i < positions.length; ++i)
        assert.equal(other.positions[i], i % 3 === 0 ? -positions[i]! : positions[i]);
      for (let i = 0; i < indices.length; i += 3)
        assert.deepEqual([...other.indices.slice(i, i + 3)], [indices[i], indices[i + 2], indices[i + 1]]);
    });
    const polygon = compiler.model.product({ ...subject, branches: [horn] }, { type: "polygon" });
    assert.ok(polygon.success && polygon.value.parts.some((part) => part.id === "branch/crown"));
    assert.deepEqual(rigOf(compiler, { ...subject, branches: [] }), base);
    assert.deepEqual(rigOf(compiler, subject), base);
  } finally {
    compiler.close();
  }
});

test("paired branches follow opposite limbs and their own children during a unilateral turn", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const rig = rigOf(compiler, {
      type: "human", id: "limbs", parameters: HUMAN_TEST_PEOPLE.averageMan.params, branches: fins,
    });
    const poser = Pose.prepareRigPoser({ rig, root });
    const place = (angle: number) => new Map(Pose.linkBones(poser.rig, poser.pose({
      root: null, values: [{ coordinate: { of: "leftUpperArm", axis: "y" }, value: angle }],
    }).frames).map((bone) => [bone.bone, bone]));
    const before = place(0);
    const turned = place(-48);
    for (const suffix of ["fin", "last"]) {
      assert.notDeepEqual(turned.get("branch/" + suffix + "L"), before.get("branch/" + suffix + "L"));
      assert.deepEqual(turned.get("branch/" + suffix + "R"), before.get("branch/" + suffix + "R"));
    }
    const opposite = new Map(rig.symmetries![0]!.parts.map(({ from, to }) => [from, to]));
    const parents = new Map(rig.joints!.map(({ parent, child }) => [child, parent]));
    for (const { id } of fins)
      assert.equal(parents.get(opposite.get("branch/" + id)!), opposite.get(parents.get("branch/" + id)!));
  } finally {
    compiler.close();
  }
});

test("paired branches place each polygon root on the matching anatomical pivot", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const person = { type: "human", id: "limbs", parameters: HUMAN_TEST_PEOPLE.smallMan.params, branches: fins } as const;
    const figure = compiler.model.product(person, { type: "humanoid" });
    const polygon = compiler.model.product(person, { type: "polygon" });
    assert.ok(figure.success && polygon.success);
    for (const [id, parent] of [["finL", "leftUpperArm"], ["finR", "rightUpperArm"]]) {
      const part = polygon.value.parts.find((one) => one.id === "branch/" + id)!;
      const joint = figure.value.joints.find(({ carrier }) => carrier === parent)!;
      assert.ok(part.geometry.type === "mesh");
      const points = part.geometry.mesh.positions;
      // The root is a diamond about the declared frame, which has zero lateral shift.
      assert.ok(Math.abs((points[0]! + points[6]!) / 2 - joint.position[0]) < 1e-12, id);
    }
  } finally {
    compiler.close();
  }
});

test("paired branches bind to opposite skin joints and retain that choice through storage", () => {
  const input = createHumanTubeConstruction(1, { contact: false, branches: fins });
  const skin = Skin.prepare(input);
  const identity = Skin.identity(input);
  const bytes = Skin.encode(skin, identity, 64 * 1024 * 1024);
  for (const prepared of [skin, Skin.decode(bytes, identity, bytes.length)]) {
    const instance = prepared.instantiate();
    try {
      const left = instance.partPositions("branch/lastL").slice();
      const right = instance.partPositions("branch/lastR").slice();
      assert.ok(instance.applyPose({ root: null, values: [
        { coordinate: { of: "leftUpperArm", axis: "y" }, value: -48 },
      ] }).success);
      assert.notDeepEqual(instance.partPositions("branch/lastL"), left);
      assert.deepEqual(instance.partPositions("branch/lastR"), right);
    } finally {
      instance.dispose();
    }
  }
});

test("branch outlines must correspond through the whole strip, preserving unrelated tapered and rotated shells", () => {
  const { outline } = ring(1, 1);
  // These four rails all pass through (0, 0, 0.5) even though both caps are convex.
  const reversed = { at: 1, outline: [...outline.slice(2), ...outline.slice(0, 2)] };
  const result = admitFigureBranches([
    { ...tail, sections: [ring(0, 1), reversed] }, tip, horn,
    { ...horn, id: "twisted", sections: [ring(0, 1), {
      at: 1, outline: outline.map(({ x, y }) => ({ x: 2 + x / 2 - y / 4, y: y / 2 + x / 4 })),
    }] },
    { ...horn, id: "straight", sections: [ring(0, 1), ring(1, 1)] },
    { ...horn, id: "quarter", sections: [ring(0, 1), {
      at: 1, outline: [...outline.slice(1), outline[0]!],
    }] },
    // The four triangulation diagonals, rather than the corner rails, collapse here.
    { ...horn, id: "fold", sections: [ring(0, 1), {
      at: 1, outline: [outline[3]!, ...outline.slice(0, 3)],
    }] },
  ], new Set(["head", "hips"]), "human.rig");
  assert.deepEqual(result.warnings.map(({ segments }) => segments), [
    ["branches", 0, "sections", 1, "outline"], ["branches", 1, "anchor"],
    ["branches", 6, "sections", 1, "outline"],
  ]);
  assert.deepEqual(result.value.map(({ id }) => id), ["crown", "quarter", "straight", "twisted"]);
});

test("branches preserve valid siblings and report every missing, duplicate and cyclic input", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const branches = [
      { ...horn, decorative: true },
      { ...tail, anchor: "tip" }, tip,
      { ...wing, anchor: "lost" },
      { ...horn, id: "same" }, { ...horn, id: "same" },
      { ...horn, id: "invalid", sections: [], turns: [turn, turn] },
    ];
    const result = compiler.model.product({
      type: "human", id: "subject", parameters: HUMAN_TEST_PEOPLE.averageMan.params, branches,
    }, { type: "rig" });
    assert.ok(result.success);
    const links = result.value.links.filter(({ id }) => id.startsWith("branch/"));
    assert.deepEqual(links.map(({ id }) => id), ["branch/crown"]);
    assert.deepEqual(links[0]!.solids, []);
    assert.equal(links[0]!.mass!.mass, 0);
    const warnings = result.warnings?.filter(({ segments }) => segments.includes("branches"));
    // The public compiler publishes findings in declaration path order.
    assert.deepEqual(warnings?.map(({ segments }) => segments.slice(segments.indexOf("branches") + 1)), [
      [1, "anchor"], [2, "anchor"], [3, "anchor"], [4, "id"], [5, "id"],
      [6, "sections"], [6, "turns", 1, "id"],
    ]);
  } finally {
    compiler.close();
  }
});

test("branches require usable axes, masses, sections and membrane spans", () => {
  const reversed = { at: 0, outline: [...horn.sections[0]!.outline].reverse() };
  const long = Number.MAX_VALUE;
  const result = admitFigureBranches([
    { ...horn, id: "zero", frame: { position: origin, rotation: { ...origin, w: 0 } },
      turns: [{ ...turn, direction: origin, range: { least: 1, most: 2 } }] },
    { ...wing, mass: { ...wing.mass!, moments: { ...origin, z: -1 } },
      membrane: { corner: 0, edge: [wing.sections[0]!.outline[0]!, { x: 1, y: 0 }] } },
    { ...horn, id: "reversed", sections: [reversed, ring(0, 1)] },
    { ...horn, id: "overflow", sections: [ring(0, long), ring(1, 1)],
      membrane: { corner: 0, edge: [{ x: -long, y: 0 }, { x: 2, y: 0 }] } },
    { ...horn, turns: [{ ...turn, direction: { x: long, y: long, z: 0 } }] },
  ], new Set(["head", "chest"]), "human.rig");
  assert.deepEqual(result.warnings.map(({ segments }) => segments.slice(1)), [
    [0, "turns", 0, "range"], [0, "turns", 0, "direction"], [0, "frame"],
    [1, "membrane", "edge", 0], [1, "mass"], [2, "sections", 0, "outline"],
    [2, "sections", 1, "at"], [3, "sections", 0, "outline"], [3, "membrane", "edge", 0],
  ]);
  assert.deepEqual(result.value.map(({ id }) => id), ["crown"]);
  assert.deepEqual(result.value[0]!.turns![0]!.direction, V.normalize({ x: 1, y: 1, z: 0 }));
});

test("branch poses, normalized bindings and shared membrane edges survive a reverse seek and archive", () => {
  const construction = createHumanTubeConstruction(1, { contact: false, branches: parts });
  const prepared = Skin.prepare(construction);
  const identity = Skin.identity(construction);
  const bytes = Skin.encode(prepared, identity, 64 * 1024 * 1024);
  const restored = Skin.decode(bytes, identity, bytes.length);
  assert.throws(() => Skin.decode(bytes, Skin.identity(createHumanTubeConstruction()), bytes.length));
  const samples: Float64Array[] = [];
  for (const skin of [prepared, restored]) {
    for (const piece of skin.mouthMeshes.filter(({ name }) => name.startsWith("branch/"))) {
      const binding = piece.mesh.skin!;
      assert.deepEqual(binding.joints, [piece.bone]);
      for (let i = 0; i < binding.weights.length; i += 4)
        assert.equal(binding.weights[i]! + binding.weights[i + 1]! + binding.weights[i + 2]! + binding.weights[i + 3]!, 1);
    }
    const instance = skin.instantiate();
    const wearer = garmentWearer(skin);
    assert.ok(wearer.success);
    try {
      const initial = instance.snapshot();
      const neutral = instance.partPositions("branch/port").slice();
      const response = instance.applyPose({ root: null, values: [
        { coordinate: { of: "branch/port", axis: "fold" }, value: 56 },
        { coordinate: { of: "branch/base", axis: "fold" }, value: -42 },
        { coordinate: { of: "head", axis: "twist" }, value: 21 },
      ] });
      assert.ok(response.success);
      const posed = wearer.value.pose(instance, response.value.revision);
      assert.ok(posed.success);
      const span = instance.partPositions("branch/port").slice();
      const sheet = instance.partPositions("branch/port/sheet");
      assert.notDeepEqual(span, neutral);
      for (let i = 0; i < wing.sections.length; ++i)
        assert.deepEqual(sheet.slice(6 * i, 6 * i + 3), span.slice(12 * i, 12 * i + 3));
      assert.deepEqual(posed.value.obstacles!.find((part) => part.id === "branch/port")!.mesh.positions, Array.from(span));
      samples.push(span);
      assert.ok(instance.restore(initial).success);
      assert.deepEqual(instance.partPositions("branch/port"), neutral);
    } finally {
      instance.dispose();
    }
  }
  assert.deepEqual(samples[0], samples[1]);
});
