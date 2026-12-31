import assert from "node:assert/strict";

import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryModel,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanBranch,
  IAutoMovieHumanInput,
  IAutoMovieHumanPolygonLook,
  IAutoMovieHumanProducts,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieRigJoint,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { afterAll, beforeAll, describe, test } from "vitest";

import { AutoMovieHumanModel } from "../../model/AutoMovieHumanModel";
import { restFrames } from "../figure-rig/restFrames";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { placePolygonPart } from "../test/polygon/placePolygonPart";
import { facetHumanPolygon } from "./facetHumanPolygon";
import { humanPolygonModel } from "./humanPolygonModel";
import { humanPolygonModules } from "./humanPolygonModules";
import { humanPolygon } from "./humanPolygon";
import { humanRings } from "./humanRings";

function outline(at: number, size: number): IAutoMovieHumanBranch.ISection {
  return { at, outline: [
    { x: size, y: 0 }, { x: 0, y: size }, { x: -size, y: 0 }, { x: 0, y: -size },
  ] };
}
const wing: IAutoMovieHumanBranch = {
  id: "port", anchor: "chest",
  frame: { position: { x: 0.1, y: 0.1, z: -0.08 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90) },
  sections: [outline(0, 0.02), outline(0.3, 0.01)],
  membrane: { corner: 0, edge: [{ x: 0.13, y: 0 }, { x: 0.08, y: 0 }] },
};
const horn: IAutoMovieHumanBranch = {
  id: "crown", anchor: "head", decorative: true,
  frame: { position: { x: 0, y: 0.08, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
  sections: [outline(0, 0.02), outline(0.1, 0.01)],
};
const person: IAutoMovieHumanInput = {
  type: "human", id: "polygon", parameters: HUMAN_TEST_PEOPLE.averageMan.params,
};
const winged: IAutoMovieHumanInput = { ...person, branches: [wing, horn] };

/** One mesh of the triangles whose equal corners are joined again. */
function weld(mesh: IAutoMovieMesh): IAutoMovieMesh {
  const known: Map<string, number> = new Map();
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i: number = 0; i < mesh.positions.length; i += 3) {
    const corner: readonly number[] = [0, 1, 2].map((k) => mesh.positions[i + k]! + 0);
    const key: string = corner.join(",");
    if (!known.has(key)) {
      known.set(key, positions.length / 3);
      positions.push(...corner);
    }
    indices.push(known.get(key)!);
  }
  return { positions, indices, normals: null, uvs: null, skin: null };
}

describe("the polygon man as a model of its own", () => {
  const compiler = new AutoMovieCompiler();
  let model: IAutoMovieModel;
  let modules: readonly IAutoMovieHumanProducts.IPolygonModule[];
  beforeAll(() => {
    model = read(winged);
    const product = compiler.model.product(winged, { type: "polygonModules" });
    assert.ok(product.success);
    modules = product.value;
  });
  afterAll(() => compiler.close());

  function read(
    input: IAutoMovieHumanInput,
    look: IAutoMovieHumanPolygonLook = {},
  ): IAutoMovieModel {
    const result = compiler.model.product(input, { type: "polygon", ...look });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return result.value;
  }

  test("an invalid ring, band or carrier leaves the other measured parts in order", () => {
    const humanoid = compiler.model.product(person, { type: "humanoid" });
    const bind = compiler.model.product(person, { type: "polygonBind" });
    assert.ok(humanoid.success && bind.success);
    const sections = humanRings(bind.value.map((row) =>
      row.bone === "leftIndexDistal" ? { ...row, radius: 0 } : row));
    assert.ok(!sections.success && sections.value);
    assert.equal(sections.errors.length, 1);
    const { modules: rings } = sections.value;
    assert.ok(!rings.some(({ bone }) => bone === "leftIndexDistal"));
    const bands = humanPolygon({
      ...sections,
      value: { ...sections.value, modules: rings.map((row) =>
        row.bone === "leftMiddleDistal" ? { ...row, rings: row.rings.slice(0, 1) } : row) },
    });
    assert.ok(!bands.success && bands.value);
    assert.equal(bands.errors.length, 2);
    assert.deepEqual(bands.errors[0], sections.errors[0]);
    assert.match(bands.errors[1]!.reason, /leftMiddleDistal/);
    const { parts } = bands.value;
    assert.deepEqual(parts.map(({ id }) => id),
      rings.map(({ bone }) => bone).filter((bone) => bone !== "leftMiddleDistal"));
    const kept = humanPolygonModules(humanoid.value, {
      parts: [parts[0]!, { ...parts[0]!, id: "unknown" }, ...parts.slice(1)],
    });
    assert.ok(!kept.success && kept.value);
    assert.deepEqual(kept.errors.map(({ segments }) => segments), [["parts", 1]]);
    assert.deepEqual(kept.value.map(({ bone }) => bone), parts.map(({ id }) => id));
  });

  test("every part rests with its triangles of the bind where the rig of the person holds its carrier", () => {
    assert.deepEqual(model.parts.map(({ id }) => id), modules.map(({ bone }) => bone));
    const profile = compiler.model.product(winged, { type: "rig" });
    const humanoid = compiler.model.product(winged, { type: "humanoid" });
    assert.ok(profile.success && humanoid.success);
    const { root } = model.rig!;
    const bind: Map<string, IAutoMovieRigidTransform> = new Map();
    for (const { bone, parent, rest: { translation: position, rotation } } of humanoid.value.bones)
      bind.set(bone, parent === null ? { position, rotation }
        : AutoMovieGeometryRigidTransform.prepareCompose(bind.get(parent)!)({ position, rotation }));
    const hung: ReadonlyMap<string, IAutoMovieRigidTransform> = restFrames(profile.value.joints!);
    for (const { bone, carrier, positions, indices } of modules) {
      const { part, mesh, corners } = placePolygonPart(model, bone);
      assert.equal(part.attachedBone, carrier);
      assert.equal(corners.length, indices.length, bone);
      const local = AutoMovieGeometryRigidTransform.prepareLocalPoint(bind.get(carrier)!);
      const frame: IAutoMovieRigidTransform | undefined = hung.get(carrier);
      assert.equal(frame === undefined, carrier === "hips", bone);
      const place = AutoMovieGeometryRigidTransform.preparePoint(frame ? AutoMovieGeometryRigidTransform.prepareCompose(root)(frame) : root);
      for (const [i, index] of indices.entries())
        assert.ok(AutoMovieGeometryVector3.distance(corners[i]!, place(local({
          x: positions[3 * index]!, y: positions[3 * index + 1]!, z: positions[3 * index + 2]!,
        }))) < 1e-12, bone);
      const topology = AutoMovieGeometryMeshInspectionOperations.inspectMeshTopology(weld(mesh));
      assert.equal(topology.degenerate, 0, bone);
      assert.equal(topology.watertight, bone !== "branch/port/sheet", bone);
      if (topology.watertight) assert.ok(topology.volume > 0, bone);
    }
    // The arms hang, so each hand rests beside a thigh and below the pelvis joint.
    for (const hand of ["leftHand", "rightHand"])
      assert.ok(placePolygonPart(model, hand).corners.every(({ y }) => y < root.position.y), hand);
  });

  test("every corner states the outward normal of its own facet", () => {
    for (const { id } of model.parts) {
      const { mesh } = placePolygonPart(model, id);
      const at = (list: ArrayLike<number>, i: number): IAutoMovieVector3 =>
        ({ x: list[3 * i]!, y: list[3 * i + 1]!, z: list[3 * i + 2]! });
      for (let i: number = 0; i < mesh.positions.length / 3; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => at(mesh.positions, i + k)) as [
          IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3,
        ];
        const normal: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(b, a), AutoMovieGeometryVector3.subtract(c, a)));
        for (const k of [0, 1, 2])
          assert.ok(AutoMovieGeometryVector3.distance(at(mesh.normals!, i + k), normal) < 1e-12, id);
      }
    }
  });

  test("a triangle without area is left out and the others keep their order", () => {
    const corners: readonly number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 2, 0, 0];
    const mesh = facetHumanPolygon(corners, [0, 1, 3, 0, 1, 2], (point) => point);
    assert.deepEqual(mesh.positions, [0, 0, 0, 1, 0, 0, 0, 1, 0]);
    assert.deepEqual(mesh.normals, [0, 0, 1, 0, 0, 1, 0, 0, 1]);
    assert.deepEqual(mesh.indices, [0, 1, 2]);
  });

  test("a compression brings the front of the chest back by its metres and leaves the back", () => {
    const rig = compiler.model.product(person, { type: "rig" });
    assert.ok(rig.success);
    const channel = model.rig!.rig.channels!.find(({ id }) => id === "compression")!;
    // The body's own rig measures the same chest by its solids.
    const same = rig.value.channels!.find(({ id }) => id === "compression")!;
    assert.ok(Math.abs(channel.range!.most - same.range!.most) < 1e-9);
    const [output] = model.outputs!;
    assert.deepEqual([model.outputs!.length, output!.channel, output!.to],
      [1, "compression", { type: "scale", part: "chest", axis: "z" }]);
    const pressed: number = channel.range!.most;
    const rest = placePolygonPart(model, "chest").corners;
    const given = placePolygonPart(model, "chest", 1 + output!.factor * pressed).corners;
    const joint = compiler.model.product(person, { type: "humanoid" });
    assert.ok(joint.success);
    const [, height, middle] = joint.value.joints.find(({ bone }) => bone === "chest")!.position;
    // The front and the back of the section at the joint.
    const level = rest.flatMap((corner, i) => Math.abs(corner.y - height) < 1e-9 ? [i] : []);
    const front = level.reduce((a, b) => rest[b]!.z > rest[a]!.z ? b : a);
    const back = level.reduce((a, b) => rest[b]!.z < rest[a]!.z ? b : a);
    assert.ok(rest[front]!.z > middle && rest[back]!.z < middle);
    assert.ok(Math.abs(rest[front]!.z - given[front]!.z - pressed) < 1e-9);
    assert.ok(Math.abs(rest[back]!.z - given[back]!.z) < 1e-9);
  });

  test("only a sheet without a back is drawn from both sides", () => {
    const sided = new Map(model.materials.map(({ id, doubleSided }) => [id, doubleSided === true]));
    assert.deepEqual(model.parts.filter(({ material }) => sided.get(material!)).map(({ id }) => id),
      ["branch/port/sheet"]);
    assert.deepEqual(read(person).materials.map(({ id }) => id), ["clay"]);
  });

  test("the fits let the parts meet as the solids of the whole rig do", () => {
    const rig = compiler.model.product(winged, { type: "rig" });
    assert.ok(rig.success);
    const ids = model.parts.map(({ id }) => id);
    const wanted = AutoMovieHumanModel.polygonContacts(rig.value, ids);
    assert.ok(wanted.success);
    const crown = "branch/crown";
    const physical = model.fits!.filter(({ depth }) => depth !== undefined);
    assert.equal(physical.length, 1);
    assert.equal(physical[0]!.depth, wanted.value.give);
    assert.deepEqual(physical[0]!.parts, ids.filter((id) => id !== crown));
    const joined = new Set(model.fits!.flatMap(({ parts, depth }) =>
      depth === undefined ? [[...parts].sort().join(" ")] : []));
    for (const pair of wanted.value.exclusions)
      assert.ok(joined.has([...pair].sort().join(" ")), pair.join(" "));
    for (const id of ids)
      if (id !== crown) assert.ok(joined.has([crown, id].sort().join(" ")), id);
    // Two hands may touch and may not pass through one another.
    assert.ok(!joined.has("leftHand rightHand"));
  });

  test("colours reach their parts alone, and what cannot be drawn is told", () => {
    const clay = model.materials.find(({ id }) => id === "clay")!.baseColor;
    const painted = read(winged, { colors: { chest: "#FF0000", "branch/port/sheet": "#ff0000" } });
    const colorOf = (one: IAutoMovieModel, part: string) => {
      const { material } = one.parts.find(({ id }) => id === part)!;
      return one.materials.find(({ id }) => id === material)!;
    };
    assert.deepEqual([colorOf(painted, "chest").baseColor.r, colorOf(painted, "chest").baseColor.g], [1, 0]);
    assert.equal(colorOf(painted, "chest").doubleSided, undefined);
    assert.equal(colorOf(painted, "branch/port/sheet").baseColor.r, 1);
    assert.equal(colorOf(painted, "branch/port/sheet").doubleSided, true);
    assert.deepEqual(colorOf(painted, "head").baseColor, clay);
    const odd = compiler.model.product(person, {
      type: "polygon", colors: { chest: "red", tail: "#FF0000" },
      hair: { color: "black", style: "bun", bun: { radius: 0, rise: 0, back: 0 } },
    });
    assert.ok(odd.success);
    assert.deepEqual(odd.warnings!.filter(({ producer }) => producer === "human.polygonModel")
      .map(({ segments }) => segments), [
      ["colors", "chest"], ["colors", "tail"], ["hair", "bun", "radius"], ["hair", "color"],
    ]);
    assert.deepEqual(colorOf(odd.value, "chest").baseColor, clay);
    assert.deepEqual(colorOf(odd.value, "hair").baseColor, clay);
    assert.ok(!odd.value.parts.some(({ id }) => id === "hair.bun"));
  });

  test("hair rides the head in shares of its extents and touches nothing", () => {
    const bare = read(person);
    const { part, corners } = placePolygonPart(bare, "head");
    const span = (points: readonly IAutoMovieVector3[], axis: "x" | "y" | "z") => {
      const values = points.map((point) => point[axis]);
      const [least, most] = [Math.min(...values), Math.max(...values)];
      return { size: most - least, centre: (least + most) / 2 };
    };
    for (const [hair, ids] of [
      [{ color: "#201510", style: "crop" }, ["hair"]],
      [{ color: "#201510", style: "bun" }, ["hair", "hair.bun"]],
      [{ color: "#201510", style: "bun", bun: null }, ["hair"]],
      [{ color: "#201510", style: "crop", bun: { radius: 0.1, rise: 0.5, back: 0.2 } }, ["hair", "hair.bun"]],
    ] as const) {
      const dressed = read(person, { hair });
      const added = dressed.parts.slice(bare.parts.length);
      assert.deepEqual(added.map(({ id }) => id), ids);
      assert.deepEqual(dressed.parts.slice(0, bare.parts.length), bare.parts);
      const pairs = new Set(dressed.fits!.flatMap(({ parts, depth }) => depth === undefined ? [parts.join(" ")] : []));
      for (const { id, attachedBone, geometry } of added) {
        assert.equal(attachedBone, part.attachedBone);
        assert.ok(geometry.type === "mesh");
        const topology = AutoMovieGeometryMeshInspectionOperations.inspectMeshTopology(weld(geometry.mesh));
        assert.ok(topology.watertight && topology.volume > 0, id);
        // Twelve sides and eight bands, whose two polar bands are fans.
        assert.equal(geometry.mesh.positions.length / 9, 12 * 14);
        for (const { id: other } of bare.parts) assert.ok(pairs.has(`${other} ${id}`), `${other} ${id}`);
      }
      if (ids.length < 2) continue;
      const { radius, rise, back } = "bun" in hair && hair.bun ? hair.bun : { radius: 0.23, rise: 0.37, back: 0.5 };
      const ball = placePolygonPart(dressed, "hair.bun").corners;
      const [x, y, z] = (["x", "y", "z"] as const).map((axis) => span(corners, axis));
      assert.ok(Math.abs(span(ball, "y").size - 2 * radius * x!.size) < 1e-9);
      assert.ok(Math.abs(span(ball, "y").centre - y!.centre - rise * y!.size) < 1e-9);
      assert.ok(Math.abs(span(ball, "z").centre - z!.centre + back * z!.size) < 1e-9);
    }
  });

  test("a face adds marks that follow the eyes and the weights of the same person", () => {
    const bare = read(person);
    const drawn = read(person, { face: true });
    assert.deepEqual(drawn.parts.slice(0, bare.parts.length), bare.parts);
    const marks = drawn.parts.slice(bare.parts.length);
    assert.equal(marks.length, 8);
    assert.ok(marks.every(({ id, attachedBone }) => id.startsWith("face.") && attachedBone === "head"));
    const rig = compiler.model.product(person, { type: "rig" });
    assert.ok(rig.success);
    // A staging plays the rig of the person, so whatever a mark follows is the same in both.
    for (const own of [drawn.rig!.rig, rig.value]) {
      const named: ReadonlySet<string> = new Set([
        ...own.channels!.map(({ id }) => id),
        ...own.joints!.flatMap(({ id, motion }) => motion.type === "axes" ? motion.axes.map((axis) => `${id}.${axis.id}`) : []),
      ]);
      for (const { geometry } of marks) {
        assert.ok(geometry.type === "mesh");
        for (const { weight } of geometry.mesh.targets ?? [])
          for (const { coordinate: { of, axis } } of weight!.factors)
            assert.ok(named.has(axis === undefined ? of : `${of}.${axis}`), `${of} ${axis}`);
      }
    }
    for (const eye of ["leftEye", "rightEye"]) {
      const own: IAutoMovieRigJoint = drawn.rig!.rig.joints!.find(({ id }) => id === eye)!;
      const whole: IAutoMovieRigJoint = rig.value.joints!.find(({ id }) => id === eye)!;
      assert.deepEqual(own.motion, whole.motion);
      assert.ok(AutoMovieGeometryVector3.distance(own.frame.position, whole.frame.position) < 1e-12);
    }
    // The pupil stands ahead of the eye that it shows.
    const middle = (id: string): IAutoMovieVector3 => {
      const { corners } = placePolygonPart(drawn, id);
      return AutoMovieGeometryVector3.scale(corners.reduce((sum, one) => AutoMovieGeometryVector3.add(sum, one), { x: 0, y: 0, z: 0 }), 1 / corners.length);
    };
    const joints = compiler.model.product(person, { type: "humanoid" });
    assert.ok(joints.success);
    for (const side of ["left", "right"]) {
      const [x, y] = joints.value.joints.find(({ bone }) => bone === `${side}Eye`)!.position;
      const pupil = middle(`face.pupil.${side}`);
      assert.ok(Math.abs(pupil.x - x) < 2e-3 && Math.abs(pupil.y - y) < 1e-3, `${side} ${pupil.x - x} ${pupil.y - y}`);
    }
    // The marks lie in the head and may no more enter a hand than the head does.
    assert.ok(drawn.fits!.some(({ parts, depth }) => depth === undefined && parts.includes("head") && parts.includes("face.nose")));
    assert.ok(drawn.fits!.some(({ parts, depth }) => depth !== undefined && parts.includes("face.nose") && parts.includes("leftHand")));
  });

  test("a body whose contacts are unknown states no fit but that of a drawn face", () => {
    const head = modules.find(({ bone }) => bone === "head")!;
    const draw = (look: IAutoMovieHumanPolygonLook | undefined): IAutoMovieModel => {
      const model = AutoMovieGeometryModel.assembleModel(humanPolygonModel({
        bones: [{
          bone: head.carrier, parent: null,
          rest: { translation: { x: 0, y: 1, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity(), scale: { x: 1, y: 1, z: 1 } },
        }],
        modules: [head], attachments: [], figure: { pressed: "chest", head: "head" }, depth: 0.2, contacts: null,
        eyeTurn: undefined, look,
      }).value);
      if (!model.success) assert.fail(JSON.stringify(model.errors));
      return model.value;
    };
    const bare = draw(undefined);
    assert.deepEqual([bare.fits, bare.outputs, bare.rig!.rig.channels], [undefined, undefined, undefined]);
    assert.equal(bare.rig!.root.position.y, 1);
    const faced = draw({ face: true });
    assert.deepEqual(faced.fits, [{ parts: faced.parts.map(({ id }) => id) }]);
    // Without a joint for an eye, the weights of the face turn it.
    assert.ok(faced.rig!.rig.channels!.some(({ id }) => id.startsWith("eyeLook")));
  });
});
