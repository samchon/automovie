import assert from "node:assert/strict";

import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigPoseOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanBranch,
  IAutoMovieHumanInput,
  IAutoMovieHumanProducts,
  IAutoMovieRig,
  IAutoMovieRigSolidMesh,
  IAutoMovieVector3,
} from "@automovie/interface";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieHumanGarmentWearer } from "../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { AutoMovieHumanModel } from "../../model/AutoMovieHumanModel";
import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { garmentWearer } from "../garment-wearer/garmentWearer";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { placePolygonPart } from "../test/polygon/placePolygonPart";
import { createHumanTubeConstruction } from "../test/skin-rig/createHumanTubeConstruction";
import { admitFigureBranches } from "./admitFigureBranches";

const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const root = { position: origin, rotation: AutoMovieGeometryQuaternion.identity() };
const turn = { id: "fold", direction: { x: 0, y: 1, z: 0 }, range: { least: -45, most: 80 } };

function ring(at: number, size: number, offset: number = 0): IAutoMovieHumanBranch.ISection {
  return { at, outline: [
    { x: offset + size, y: 0 }, { x: offset, y: size },
    { x: offset - size, y: 0 }, { x: offset, y: -size },
  ] };
}

test("a membrane cannot reverse across its attachment between valid spans", () => {
  const branch = (y: number): IAutoMovieHumanBranch => ({
    ...horn, sections: [ring(0, 0.01), ring(0.1, 0.01)],
    membrane: { corner: 0, edge: [{ x: 0.01, y: 0.01 }, { x: 0.01, y }] },
  });
  const roots = new Set(["head"]);
  const folded = admitFigureBranches([branch(-0.01)], roots, "human.rig");
  assert.deepEqual(folded.value, []);
  assert.deepEqual(folded.warnings.map(({ segments }) => segments), [["branches", 0, "membrane", "edge", 1]]);
  const open = admitFigureBranches([branch(0.01)], roots, "human.rig");
  assert.equal(open.value.length, 1);
  assert.deepEqual(open.warnings, []);
});

const horn: IAutoMovieHumanBranch = {
  id: "crown", anchor: "head",
  frame: { position: { x: 0.04, y: 0.08, z: 0 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90) },
  sections: [ring(0, 0.02), ring(0.05, 0.014, 0.008), ring(0.1, 0.001, 0.025)],
};
const tail: IAutoMovieHumanBranch = {
  id: "base", anchor: "hips", turns: [turn],
  frame: { position: { x: 0, y: 0, z: -0.09 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle(turn.direction)(180) },
  sections: [ring(0, 0.03), ring(0.08, 0.025, 0.01), ring(0.16, 0.02)],
};
const tip: IAutoMovieHumanBranch = {
  id: "tip", anchor: "base", turns: [turn],
  frame: { position: { x: 0, y: 0, z: 0.16 }, rotation: AutoMovieGeometryQuaternion.identity() },
  sections: [ring(0, 0.02), ring(0.19, 0.004, -0.02)],
};
const wing: IAutoMovieHumanBranch = {
  id: "port", pair: "starboard", anchor: "chest",
  frame: { position: { x: 0.1, y: 0.1, z: -0.08 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle(turn.direction)(90) },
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

test("polygon carriers and modules retain their parent frames and every surface after a branch edit", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const base = { type: "human", id: "modules", parameters: HUMAN_TEST_PEOPLE.smallMan.params } as const;
    const person = { ...base, branches: [tip, wing, { ...horn, decorative: true }, tail] };
    const rig = rigOf(compiler, person);
    const prior = compiler.model.product(base, { type: "humanoid" });
    const bind = compiler.model.product(person, { type: "humanoid" });
    const drawing = compiler.model.product(person, { type: "polygon" });
    const modules = compiler.model.product(person, { type: "polygonModules" });
    assert.ok(prior.success && bind.success && drawing.success && modules.success);
    assert.deepEqual(bind.value.joints, prior.value.joints);
    assert.deepEqual(bind.value.bones.slice(0, prior.value.bones.length), prior.value.bones);
    const added = bind.value.bones.slice(prior.value.bones.length);
    const joints = rig.joints!.filter(({ child }) => child.startsWith("branch/"));
    assert.deepEqual(added.map(({ bone }) => bone), joints.map(({ child }) => child));
    for (const [index, joint] of joints.entries()) {
      const bone = added[index]!;
      assert.equal(bone.parent, joint.parent);
      assert.deepEqual(bone.rest.translation, joint.frame.position);
      assert.deepEqual(bone.rest.rotation, joint.frame.rotation);
      assert.deepEqual(bone.rest.scale, { x: 1, y: 1, z: 1 });
    }
    const missing = compiler.model.product({ ...person, branches: [tip, wing] }, { type: "humanoid" });
    assert.ok(missing.success);
    assert.deepEqual(missing.value.bones.slice(prior.value.bones.length).map(({ bone }) => bone),
      ["branch/port", "branch/starboard"]);
    assert.ok(missing.warnings?.some(({ segments }) => segments.includes("anchor")));
    assert.deepEqual(compiler.model.product(base, { type: "humanoid" }), prior);
    const pieces = drawing.value.parts.filter(({ id }) => id.startsWith("branch/"));
    assert.equal(pieces.length, 7);
    for (const { id, attachedBone } of pieces) {
      const part: IAutoMovieHumanProducts.IPolygonModule | undefined = modules.value.find(({ bone }) => bone === id);
      assert.ok(part, id);
      assert.equal(part.carrier, id.split("/sheet")[0]);
      assert.equal(attachedBone, part.carrier);
      const { corners } = placePolygonPart(drawing.value, id);
      assert.equal(corners.length, part.indices.length);
      for (const [i, index] of part.indices.entries())
        assert.ok(AutoMovieGeometryVector3.distance(corners[i]!, {
          x: part.positions[3 * index]!, y: part.positions[3 * index + 1]!, z: part.positions[3 * index + 2]!,
        }) < 1e-12, id);
    }
  } finally {
    compiler.close();
  }
});

test("polygon contacts link a membrane to its carrier and adjacent parent alone", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const person = {
      type: "human", id: "contact", parameters: HUMAN_TEST_PEOPLE.averageMan.params,
      branches: [{ ...wing, id: "port.1" }],
    } as const;
    const rig = rigOf(compiler, person);
    const ids = ["branch/port.1", "branch/port.1/sheet", "branch/starboard", "chest", "leftHand"];
    const result = AutoMovieHumanModel.polygonContacts(rig, ids);
    assert.ok(result.success);
    const joined = (a: number, b: number) => result.value.exclusions.some(
      ([first, second]) => first === ids[a] && second === ids[b],
    );
    assert.ok(joined(0, 1) && joined(0, 3) && joined(1, 3) && joined(2, 3));
    assert.ok(!joined(0, 2) && !joined(1, 2) && !joined(1, 4));
  } finally {
    compiler.close();
  }
});

test.each([0.125, 8])("an intervening mesh keeps the two remote links eligible at scale %s", (scale) => {
  const joint = (parent: string, child: string) => ({
    id: child, parent, child, frame: { ...root, position: { x: scale, y: 0, z: 0 } },
    motion: { type: "axes" as const, axes: [] },
  });
  const end = (id: string) => ({
    id, mass: null,
    solids: [{ id: `${id}/${id}.0`, kind: "sphere" as const, radius: scale / 16, transform: root, material: "support" }],
  });
  const middle: IAutoMovieRigSolidMesh = {
    id: "panel.4", kind: "mesh", transform: root, material: "sheet", closed: false,
    positions: Float64Array.of(0, 0, 0, 0, scale, 0, 0, 0, scale), indices: Uint32Array.of(0, 1, 2),
  };
  const links = [end("axle"), { id: "hub", mass: null, solids: [middle] }, end("pad")];
  const joints = [joint("axle", "hub"), joint("hub", "pad")];
  for (const ids of [["axle", "pad", "panel.4"], ["panel.4", "pad", "axle"]]) {
    const result = AutoMovieHumanModel.polygonContacts({ links, joints }, ids);
    assert.ok(result.success);
    assert.equal(result.value.exclusions.length, 2, JSON.stringify(result.value.exclusions));
    for (const end of ["axle", "pad"])
      assert.ok(result.value.exclusions.some((pair) => pair.includes(end) && pair.includes("panel.4")));
  }
});

test("attachment positions follow an edit without requiring static modules or a skin", () => {
  const executions: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe(event) {
      if (event.type === "execute") executions.push(event.name);
    },
  });
  const input = { type: "human", id: "rigged", parameters: HUMAN_TEST_PEOPLE.averageMan.params } as const;
  const target = { target: "human", id: input.id } as const;
  const read = () => {
    const result = compiler.model.product(target, { type: "humanoid" });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return result.value;
  };
  try {
    assert.ok(compiler.add(input).success);
    const ordinary = read();
    const fixed = { ...horn, id: "fixture.8", decorative: true };
    const added = { ...input, branches: [tip, tail, fixed] };
    assert.ok(compiler.update(added).success);
    const first = read();
    const saved = structuredClone(first);
    assert.deepEqual(first.attachments?.map(({ bone }) => bone), ["branch/base", "branch/fixture.8", "branch/tip"]);
    assert.deepEqual(read(), saved);
    const moved = { ...tail, frame: { ...tail.frame, position: { x: 0.125, y: 0, z: -0.09 } } };
    assert.ok(compiler.update({ ...added, branches: [moved, tip, fixed] }).success);
    const second = read();
    assert.deepEqual(read(), second);
    assert.deepEqual(second.joints, ordinary.joints);
    for (const { bone, frame, surfaces } of saved.attachments!) {
      const changed = second.attachments!.find((part) => part.bone === bone)!;
      assert.deepEqual(changed.surfaces, surfaces);
      assert.deepEqual(changed.frame.rotation, frame.rotation);
      const shift = AutoMovieGeometryVector3.subtract(changed.frame.position, frame.position);
      // Both generations share the same local drawing and the same metre bound.
      assert.ok(AutoMovieGeometryVector3.distance(shift, { ...origin, x: bone === "branch/fixture.8" ? 0 : 0.125 }) <= 1e-12);
    }
    assert.equal(executions.filter((name) => name === "human.polygonAttachments").length, 2);
    assert.ok(compiler.update(added).success);
    assert.deepEqual(read(), saved);
    assert.deepEqual(first, saved);
    assert.ok(compiler.update(input).success);
    assert.deepEqual(read(), ordinary);
    assert.deepEqual(executions.filter((name) => /skin|loft|attachedModules/iu.test(name)), []);
  } finally {
    compiler.close();
  }
});

test("polygon attachment reads reuse the drawing across requests and refresh only the changed declaration", () => {
  const runs: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe(event) {
      if (event.type === "execute") runs.push(event.name);
    },
  });
  const input = { type: "human", id: "rigged", parameters: HUMAN_TEST_PEOPLE.averageMan.params } as const;
  const target = { target: "human", id: input.id } as const;
  try {
    assert.ok(compiler.add(input).success);
    const original = compiler.model.product(target, { type: "polygonModules" });
    assert.ok(original.success);
    const extension = () => runs.filter((name) => name === "human.polygonAttachments" || name === "human.attachedModules");
    assert.deepEqual(extension(), []);
    const modified = { ...input, branches: [tip, tail, { ...horn, id: "fixture.8", decorative: true }] };
    assert.ok(compiler.update(modified).success);
    const carriers = compiler.model.product(target, { type: "humanoid" });
    assert.ok(carriers.success);
    assert.deepEqual(extension(), ["human.polygonAttachments"]);
    const copy = structuredClone(carriers.value);
    const modules = compiler.model.product(target, { type: "polygonModules" });
    assert.ok(modules.success);
    assert.ok(compiler.model.product(target, { type: "polygon" }).success);
    assert.deepEqual(compiler.model.product(target, { type: "polygonModules" }), modules);
    assert.deepEqual(extension(), ["human.polygonAttachments", "human.attachedModules"]);
    assert.deepEqual(modules.value.slice(0, original.value.length), original.value);
    const moved = { ...modified, branches: [
      { ...tail, frame: { ...tail.frame, position: { x: 0.125, y: 0, z: -0.09 } } }, tip, modified.branches[2]!,
    ] };
    assert.ok(compiler.update(moved).success);
    const edited = compiler.model.product(target, { type: "polygonModules" });
    assert.ok(edited.success);
    assert.deepEqual(extension().slice(2), ["human.polygonAttachments", "human.attachedModules"]);
    for (const { bone, positions } of modules.value) {
      const changed: IAutoMovieHumanProducts.IPolygonModule = edited.value.find((part) => part.bone === bone)!;
      if (bone === "branch/base" || bone === "branch/tip") {
        // A shift in the model's X direction carries every descendant by the same metres.
        for (const [i, value] of positions.entries())
          assert.ok(Math.abs(changed.positions[i]! - value - (i % 3 === 0 ? 0.125 : 0)) <= 1e-12);
      } else assert.deepEqual(changed.positions, positions);
    }
    assert.deepEqual(carriers.value, copy);
    assert.ok(compiler.update(input).success);
    assert.deepEqual(compiler.model.product(target, { type: "polygonModules" }), original);
    assert.deepEqual(runs.filter((name) => /skin|loft/iu.test(name)), []);
  } finally {
    compiler.close();
  }
});

test("polygon contact ownership rejects a parent cycle before placing either link", () => {
  let reads = 0;
  const links = ["gear", "rack"].map((id) => ({
    id, mass: null,
    solids: [{ id: `${id}/${id}.0`, kind: "sphere" as const, radius: 1, transform: root, material: "steel" }],
  }));
  const joints = links.map(({ id }, i) => ({
    id, child: id, parent: links[1 - i]!.id,
    motion: { type: "axes" as const, axes: [] },
    frame: { rotation: AutoMovieGeometryQuaternion.identity(), position: {
      get x(): number {
        // One full parent path per link suffices even without sharing paths.
        assert.ok(++reads <= links.length * links.length, "Repeated cyclic contact path");
        return 1;
      },
      y: 0, z: 0,
    } },
  }));
  const result = AutoMovieHumanModel.polygonContacts({ links, joints }, ["gear", "rack"]);
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.ok(result.errors.some(({ segments }) => segments.includes("joints")));
  assert.equal(reads, 0);
});

test("polygon contact ownership reports both carriers of a dotted mesh without dropping the suffix", () => {
  const mesh: IAutoMovieRigSolidMesh = {
    id: "bracket.7", kind: "mesh", transform: root, material: "sheet", closed: false,
    positions: Float64Array.of(0, 0, 0, 0, 1, 0, 0, 0, 1), indices: Uint32Array.of(0, 1, 2),
  };
  const links = ["frame", "slide"].map((id) => ({ id, mass: null, solids: [mesh] }));
  const joint = { id: "move", parent: "frame", child: "slide", frame: root, motion: { type: "axes" as const, axes: [] } };
  const result = AutoMovieHumanModel.polygonContacts({ links, joints: [joint] }, [mesh.id, "bracket"]);
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ value }) => value), ["bracket.7"]);
  assert.match(result.errors[0]!.reason, /frame.*slide/u);
  const valid = AutoMovieHumanModel.polygonContacts({ links: [links[0]!] }, ["bracket", mesh.id]);
  assert.ok(valid.success);
  assert.deepEqual(valid.value.exclusions, []);
});

test("restored wearer obstacles omit decoration and follow only the active revision of the branch", () => {
  const shell = { ...wing, id: "rib.2", anchor: "leftToes", pair: "flange" };
  const drawing = { ...horn, id: "pointer", anchor: shell.id, decorative: true };
  const input = createHumanTubeConstruction(0.75, { contact: false, branches: [drawing, shell] });
  const prepared = AutoMovieHumanPreparedSkin.prepare(input);
  const identity = AutoMovieHumanPreparedSkin.identity(input);
  const archive = AutoMovieHumanPreparedSkin.encode(prepared, identity, 64 * 1024 * 1024);
  const restored = AutoMovieHumanPreparedSkin.decode(archive, identity, archive.length);
  const snapshots = [prepared, restored].map((skin) => {
    const mounted = AutoMovieHumanGarmentWearer.prepare(skin);
    if (!mounted.success) assert.fail(JSON.stringify(mounted.errors));
    const wearer = mounted.value;
    const shellId = "branch/rib.2";
    const otherId = "branch/flange";
    const names = [shellId, shellId + "/sheet", otherId, otherId + "/sheet"];
    assert.deepEqual(wearer.neutral.obstacles?.map(({ id }) => id), names);
    const instance = skin.instantiate();
    try {
      const start = instance.snapshot();
      const original = instance.partPositions("branch/pointer").slice();
      const before = wearer.pose(instance, instance.poseRevision);
      assert.ok(before.success);
      const first = structuredClone(before.value.obstacles);
      const revision = instance.poseRevision;
      const folded = instance.applyPose({ root: null, values: [
        { coordinate: { of: shellId, axis: "fold" }, value: 40 },
      ] });
      assert.ok(folded.success);
      assert.ok(!wearer.pose(instance, revision).success);
      const moved = wearer.pose(instance, folded.value.revision);
      assert.ok(moved.success);
      assert.deepEqual(moved.value.positions, before.value.positions);
      assert.notDeepEqual(instance.partPositions("branch/pointer"), original);
      assert.deepEqual(moved.value.obstacles?.map(({ id }) => id), names);
      assert.deepEqual(before.value.obstacles, first);
      for (const [i, obstacle] of moved.value.obstacles!.entries()) {
        const placed = instance.partPositions(obstacle.id);
        assert.deepEqual(Array.from(obstacle.mesh.positions), Array.from(placed));
        if (i < 2) assert.notDeepEqual(obstacle.mesh.positions, first![i]!.mesh.positions);
        else assert.deepEqual(obstacle.mesh.positions, first![i]!.mesh.positions);
      }
      assert.ok(instance.restore(start).success);
      const again = wearer.pose(instance, instance.poseRevision);
      assert.ok(again.success);
      assert.deepEqual(again.value.obstacles, first);
      assert.deepEqual(again.value.positions, before.value.positions);
      // Even a small real turn of a weighted link must invalidate the body.
      const bent = instance.applyPose({ root: null, values: [
        { coordinate: { of: shellId, axis: "fold" }, value: 40 },
        { coordinate: { of: "rightLowerArm", axis: "flexion" }, value: 0.001 },
      ] });
      assert.ok(bent.success);
      const active = wearer.pose(instance, bent.value.revision);
      assert.ok(active.success);
      assert.notDeepEqual(active.value.positions, before.value.positions);
      assert.deepEqual(active.value.obstacles, moved.value.obstacles);
      return moved.value.obstacles;
    } finally {
      instance.dispose();
    }
  });
  assert.deepEqual(snapshots[1], snapshots[0]);
});

describe("wearer surface ownership", () => {
  let skin: ReturnType<typeof AutoMovieHumanPreparedSkin.prepare>;
  const id = "branch/brace.3/sheet";
  beforeAll(() => {
    skin = AutoMovieHumanPreparedSkin.prepare(createHumanTubeConstruction(1.25, {
      contact: false, branches: [{ ...wing, id: "brace.3", pair: "clamp" }, { ...horn, decorative: true }],
    }));
  });

  test.each(["missing", "duplicate", "carrier", "rows", "triangle"] as const)(
    "reports a %s mismatch on one independent surface before taking measurements", (fault) => {
      const part = skin.mouthMeshes.find(({ name }) => name === id)!;
      const other = skin.mouthMeshes.filter(({ name }) => name !== id);
      const indices = Array.from(part.mesh.indices!);
      [indices[0], indices[1]] = [indices[1]!, indices[0]!];
      const pieces = fault === "missing" ? [] : fault === "duplicate" ? [part, part]
        : fault === "carrier" ? [{ ...part, bone: "branch/clamp" }]
        : [{ ...part, mesh: { ...part.mesh, ...(fault === "rows"
            ? { positions: Array.from(part.mesh.positions).slice(3) } : { indices }) } }];
      const result = AutoMovieHumanGarmentWearer.prepare({ ...skin, mouthMeshes: [...pieces, ...other] });
      assert.ok(!result.success);
      assert.equal(result.value, null);
      assert.ok(result.errors.some(({ path, value, reason }) =>
        path.includes(id) || value === id || reason.includes(id)));
    },
  );

  test("surfaces follow their declared link even in reverse storage order", () => {
    const original = AutoMovieHumanGarmentWearer.prepare(skin);
    const reversed = AutoMovieHumanGarmentWearer.prepare({ ...skin, mouthMeshes: [...skin.mouthMeshes].reverse() });
    assert.ok(original.success && reversed.success);
    assert.ok(original.value.neutral.obstacles?.some((part) => part.id === id));
    assert.deepEqual(reversed.value.neutral.obstacles, original.value.neutral.obstacles);
  });
});

describe("contact profile ownership", () => {
  const links = ["base", "pivot", "roller"].map((id) => ({
    id, mass: null, solids: [
      { id: id + "/" + id + ".0", kind: "sphere" as const, radius: 0.125, transform: root, material: "steel" },
    ],
  }));
  const ids = links.map(({ id }) => id);
  const joint = (parent: string, child: string, x: number, angle: number = 0) => ({
    id: child, child, parent, motion: { type: "axes" as const, axes: [] },
    frame: { position: { x, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(angle) },
  });
  const first = joint("base", "pivot", 1);
  const second = joint("pivot", "roller", 1);

  test.each([
    ["absent parent", [first, { ...second, parent: "unknown" }]],
    ["absent child", [first, { ...second, child: "unknown" }]],
    ["two parents", [first, second, { ...second, id: "another", parent: "base" }]],
  ] as const)("reports %s against the joint declaration", (_, joints) => {
    const bad = AutoMovieHumanModel.polygonContacts({ links, joints }, ids);
    assert.ok(!bad.success);
    assert.equal(bad.value, null);
    assert.ok(bad.errors.some(({ segments }) => segments.includes("joints")));
  });

  test.each([1, -1])("a parent rotation carries the roller by its signed local offset %s", (x) => {
    const joints = [joint("base", "pivot", 1, 180), joint("pivot", "roller", x)];
    for (const profile of [{ links, joints }, { links: [...links].reverse(), joints: [...joints].reverse() }]) {
      const result = AutoMovieHumanModel.polygonContacts(profile, ids);
      assert.ok(result.success);
      const isExcluded = (a: string, b: string) =>
        result.value.exclusions.some((pair) => pair.includes(a) && pair.includes(b));
      assert.ok(isExcluded("base", "pivot") && isExcluded("pivot", "roller"));
      // The two outer radii coincide only at x=+1, since the pivot looks back along X.
      assert.equal(isExcluded("base", "roller"), x === 1);
    }
  });
});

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
    const poser = AutoMovieGeometryRigPoseOperations.prepareRigPoser({ rig, root });
    const values = [
      { coordinate: { of: "head", axis: "twist" }, value: 19 },
      { coordinate: { of: "chest", axis: "flexion" }, value: 8 },
      { coordinate: { of: "leftUpperArm", axis: "y" }, value: -56 },
      { coordinate: { of: "leftUpperLeg", axis: "flexion" }, value: 38 },
    ];
    const placed = (active: AutoMovieGeometryRigPoseOperations.IRigPoser, extra = 0) => new Map(AutoMovieGeometryRigPoseOperations.linkBones(active.rig,
      active.pose({ root: null, values: [...values, ...extra ? ["base", "port", "starboard"].map((branch) => ({
        coordinate: { of: "branch/" + branch, axis: "fold" }, value: extra,
      })) : []] }).frames).map((bone) => [bone.bone, bone]));
    const before = placed(AutoMovieGeometryRigPoseOperations.prepareRigPoser({ rig: base, root }));
    const after = placed(poser);
    const folded = placed(poser, 120);
    for (const [id, bone] of before) {
      assert.deepEqual(after.get(id), bone);
      assert.deepEqual(folded.get(id), bone);
    }
    for (const joint of rig.joints!.slice(base.joints!.length)) {
      const parent = folded.get(joint.parent)!;
      const expected = AutoMovieGeometryVector3.add(parent.worldPosition, AutoMovieGeometryQuaternion.rotateVector(parent.worldRotation, joint.frame.position));
      assert.ok(AutoMovieGeometryVector3.distance(expected, folded.get(joint.child)!.worldPosition) < 1e-12);
    }
    assert.ok(AutoMovieGeometryVector3.distance(after.get("branch/tip")!.worldPosition, folded.get("branch/tip")!.worldPosition) > 0.1);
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
    const poser = AutoMovieGeometryRigPoseOperations.prepareRigPoser({ rig, root });
    const place = (angle: number) => new Map(AutoMovieGeometryRigPoseOperations.linkBones(poser.rig, poser.pose({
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
      const { corners } = placePolygonPart(polygon.value, "branch/" + id);
      const joint = figure.value.joints.find(({ carrier }) => carrier === parent)!;
      // The root is a diamond about the declared frame, which has zero lateral shift. It is the
      // foremost section, because the fin points back.
      const front = Math.max(...corners.map(({ z }) => z));
      const across = corners.filter(({ z }) => Math.abs(z - front) < 1e-9).map(({ x }) => x);
      assert.ok(Math.abs((Math.min(...across) + Math.max(...across)) / 2 - joint.position[0]) < 1e-12, id);
    }
  } finally {
    compiler.close();
  }
});

test("paired branches bind to opposite skin joints and retain that choice through storage", () => {
  const input = createHumanTubeConstruction(1, { contact: false, branches: fins });
  const skin = AutoMovieHumanPreparedSkin.prepare(input);
  const identity = AutoMovieHumanPreparedSkin.identity(input);
  const bytes = AutoMovieHumanPreparedSkin.encode(skin, identity, 64 * 1024 * 1024);
  for (const prepared of [skin, AutoMovieHumanPreparedSkin.decode(bytes, identity, bytes.length)]) {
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
  assert.deepEqual(result.value[0]!.turns![0]!.direction, AutoMovieGeometryVector3.normalize({ x: 1, y: 1, z: 0 }));
});

test("branch poses, normalized bindings and shared membrane edges survive a reverse seek and archive", () => {
  const construction = createHumanTubeConstruction(1, { contact: false, branches: parts });
  const prepared = AutoMovieHumanPreparedSkin.prepare(construction);
  const identity = AutoMovieHumanPreparedSkin.identity(construction);
  const bytes = AutoMovieHumanPreparedSkin.encode(prepared, identity, 64 * 1024 * 1024);
  const restored = AutoMovieHumanPreparedSkin.decode(bytes, identity, bytes.length);
  assert.throws(() => AutoMovieHumanPreparedSkin.decode(bytes, AutoMovieHumanPreparedSkin.identity(createHumanTubeConstruction()), bytes.length));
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
