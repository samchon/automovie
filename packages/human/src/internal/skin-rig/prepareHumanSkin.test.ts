import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { deserialize, serialize } from "node:v8";
import { describe, test } from "vitest";
import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryModelValidationOperations,
  AutoMovieGeometrySkinKeys,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieHumanSkinPoint,
  IAutoMovieHumanSkinPreparationStage,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkin,
  IAutoMovieResolvedBone,
  IAutoMovieRigPose,
  IAutoMovieSkinRig,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { HUMAN_TWIST_SEGMENTS } from "../body-rig/HUMAN_TWIST_SEGMENTS";
import { createHumanSkinTubeMesh } from "../test/skin-rig/createHumanSkinTubeMesh";
import { createHumanTubeConstruction } from "../test/skin-rig/createHumanTubeConstruction";
import { bindHumanTube } from "../test/skin-rig/bindHumanTube";
import { stateHumanValues } from "../test/skin-rig/stateHumanValues";
import { bindHumanSkinPiece } from "./bindHumanSkinPiece";
import { createHumanSkinInstance } from "./createHumanSkinInstance";
import { prepareHumanTargetShape } from "./prepareHumanTargetShape";
import { smoothSkinNormals } from "./smoothSkinNormals";

/**
 * The dense tube scaled by `scale`, with one forward-facing patch of each lip.
 *
 * The upper lip's lowest vertex is the mesh's sixth from the end and the lower
 * lip's the third, either side of the oral fissure at the midline.
 */
function syntheticMesh(
  scale: number = 1,
): Pick<
  IAutoMovieConstructionRealization.IMesh,
  "positions" | "indices" | "coordinates" | "owners"
> {
  const tube: ReturnType<typeof createHumanSkinTubeMesh> =
    createHumanSkinTubeMesh();
  const owners: string[] = [...tube.owners];
  const positions: number[] = Array.from(tube.positions);
  const coordinates: number[] = Array.from(tube.coordinates);
  const indices: number[] = Array.from(tube.indices);
  const trunk: number = owners.indexOf("trunk");
  // Both patches face +X and hang from the forehead, which the body weights'
  // template matches. The upper lip's lowest vertex holds the trunk's last
  // station.
  for (const corners of [
    [[0.1, 1.515, 0, 815], [0.1, 1.6, -0.02, 805], [0.1, 1.6, 0.02, 805]],
    [[0.1, 1.501, 0, 801], [0.1, 1.6, -0.03, 791], [0.1, 1.6, 0.03, 791]],
  ])
    for (const [x, y, z, station] of corners) {
      indices.push(positions.length / 3);
      positions.push(x!, y!, z!);
      coordinates.push(trunk, station!, Math.sign(z!));
    }
  return {
    positions: positions.map((x: number): number => x * scale),
    indices,
    coordinates,
    owners,
  };
}

test("Retain isolated and joined head and toe defects across grid changes", () => {
  // A continuous strip with two separate reversed triangles at toe height
  // and one at lip height. Keep the eye patch sound on both grids.
  for (const across of [8, 16]) {
    const positions: number[] = [];
    const indices: number[] = [];
    for (let row = 0; row <= 32; ++row) {
      for (let column = 0; column <= across; ++column) {
        const v = positions.length / 3;
        positions.push(column / across, row / 20, 0);
        if (row && column) indices.push(v - across - 2, v - across - 1, v, v - across - 2, v, v - 1);
      }
    }
    const inspect = (start: number, end: number) => {
      const strip = indices.slice(6 * across * start, 6 * across * end);
      let reads = 0;
      const defects = AutoMovieGeometryMeshInspectionOperations.measureMeshDefects({
        positions,
        indices: new Proxy(strip, { get(data, key) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(data, key);
        } }),
      });
      assert.equal(reads, strip.length + 2 * defects.length);
      return defects.filter(({ kind }) => kind === "inconsistent").map(({ vertices }) => {
        const y = Math.max(...vertices.map((v) => positions[3 * v + 1]!));
        return { vertices, region: y < 0.2 ? "toe" : y <= 1.5 ? "lip" : "eye" };
      });
    };
    const flip = () => {
      for (const [row, column] of [[1, 1], [1, 4], [29, 3]] as const) {
        const i = 6 * (row * across + column);
        [indices[i], indices[i + 1]] = [indices[i + 1]!, indices[i]!];
      }
    };
    assert.deepEqual(inspect(0, 32), []);
    flip();
    const toes = inspect(0, 4);
    const head = inspect(28, 32);
    assert.deepEqual(toes.map(({ region }) => region), Array(6).fill("toe"));
    assert.deepEqual(head.map(({ region }) => region), Array(3).fill("lip"));
    const joined = inspect(0, 32);
    assert.deepEqual(joined, [...toes, ...head]);
    assert.deepEqual(inspect(0, 32), joined);
    flip();
    assert.deepEqual(inspect(0, 32), []);
  }
});

describe("prepareHumanSkin universal anatomical invariants", (): void => {
  /** The small registered body under the tube with the two patches of the lips. */
  function synthetic(
    options: Partial<AutoMovieHumanPreparedSkin.IPrepareOptions> = {}, scale: number = 1,
  ): AutoMovieHumanPreparedSkin.IConstruction {
    return { ...createHumanTubeConstruction(scale, options), mesh: syntheticMesh(scale) };
  }
  const lowerLip: number = createHumanSkinTubeMesh().positions.length / 3 + 3;
  const upperLip: number = lowerLip - 3;
  let skin: IAutoMovieHumanPreparedSkin | undefined;
  let withoutContact: IAutoMovieHumanPreparedSkin | undefined;
  function prepareWithoutContact(): IAutoMovieHumanPreparedSkin {
    return withoutContact ??= AutoMovieHumanPreparedSkin.prepare(synthetic({ contact: false }));
  }
  function prepareSyntheticSkin(): IAutoMovieHumanPreparedSkin {
    return skin ??= AutoMovieHumanPreparedSkin.prepare(synthetic());
  }

  test("trimming away a vertex preserves the surface and its attachment chart", (): void => {
    const source: ReturnType<typeof syntheticMesh> = syntheticMesh();
    const trimmed: ReturnType<typeof syntheticMesh> = syntheticMesh();
    trimmed.positions.splice(3, 0, 0.04, 1.35, 0.14);
    trimmed.coordinates.splice(3, 0, 0, 900, Math.PI / 3);
    trimmed.indices = trimmed.indices.map((v: number): number => v === 0 ? 0 : v + 1);
    const original: typeof trimmed = structuredClone(trimmed);
    const construction: AutoMovieHumanPreparedSkin.IConstruction = synthetic({ contact: false });
    const left: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare({ ...construction, mesh: source });
    const right: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare({ ...construction, mesh: trimmed });
    assert.deepEqual(trimmed, original);
    const end: number = right.coordinate(upperLip).station;
    assert.ok(Math.abs(end - 1) < 1e-12, `upper lip station ${end}`);
    assert.deepEqual(Array.from(right.bodyMesh.indices!), source.indices);
    // Preparation quantizes base attributes to single precision for the
    // compact archive; compare against the exactly quantized source.
    assert.deepEqual(
      right.bodyMesh.positions,
      Float32Array.from(source.positions),
    );
    const a: IAutoMovieHumanSkinInstance = left.instantiate();
    const b: IAutoMovieHumanSkinInstance = right.instantiate();
    try {
      for (const instance of [a, b])
        assert.ok(instance.patch({ values: stateHumanValues({ jawOpen: 0.5 }) }).success);
      const expected: Float64Array = a.positions();
      for (let v: number = 0; v < expected.length / 3; ++v) {
        const address: ReturnType<typeof left.coordinate> = left.coordinate(v);
        const current: typeof address = right.coordinate(v);
        assert.equal(current.owner, address.owner);
        assert.ok(Math.abs(current.station - address.station) < 1e-12);
        assert.ok(Math.abs(current.phase - address.phase) < 1e-12);
        const point: IAutoMovieVector3 = b.skinPoint(right.locate(address));
        assert.ok(AutoMovieGeometryMath.hypot(
          point.x - expected[3 * v]!,
          point.y - expected[3 * v + 1]!,
          point.z - expected[3 * v + 2]!,
        ) <= 1e-9, `attachment ${v}`);
      }
    } finally {
      a.dispose();
      b.dispose();
    }
  });
  test("stage progress preserves the measured times and reports only executed stages", (): void => {
    const events: IAutoMovieHumanSkinPreparationStage[] = [];
    const prepared: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(synthetic({
      contact: false,
      onContactProgress: (): never => assert.fail("Contact is disabled"),
      onStage: (stage: IAutoMovieHumanSkinPreparationStage): void => {
        events.push({ ...stage });
        stage.milliseconds = -1;
      },
    }));
    assert.deepEqual(events, prepared.stages);
    assert.equal(events[0]!.stage, "skeleton");
    assert.equal(events.at(-1)!.stage, "model");
    for (const event of events) assert.notEqual(event.stage, "contact");
  });

  test("standalone assembly reports a duplicate material and retains the weighted skin", () => {
    const first = prepareWithoutContact();
    const material = first.model.materials.find(({ id }) => id === "human.skin")!;
    const prepared = AutoMovieHumanPreparedSkin.prepare(synthetic({ contact: false, materials: [material] }));
    assert.deepEqual(prepared.model.materials, first.model.materials);
    assert.ok(prepared.constructionDiagnostics.some(({ detail }) =>
      detail.includes("materials.") && detail.includes("Duplicate material")));
    const body = prepared.model.parts.find(({ id }) => id === "body");
    assert.ok(body?.geometry.type === "mesh");
    assert.equal(body.geometry.mesh.positions, prepared.bodyMesh.positions);
    assert.equal(body.geometry.mesh.skin!.weights, prepared.bodyMesh.skin!.weights);
    assert.deepEqual(prepared.model.rig, first.model.rig);
    assert.equal(AutoMovieHumanPreparedSkin.dress(prepared, {}).model, prepared.model);
  });

  test("prepares a single right globe without a left piece", (): void => {
    const positions: number[] = [0.08, 1.58, 0.032, 0.09, 1.58, 0.032, 0.08, 1.59, 0.032];
    const prepared: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(synthetic({
      eyePieces: [{ name: "eye.globe", joint: "rightEye", positions, indices: [0, 1, 2] }],
    }));
    assert.equal(prepared.eyeMeshes.length, 1);
    assert.equal(prepared.eyeMeshes[0]!.bone, "rightEye");
    const instance: IAutoMovieHumanSkinInstance = prepared.instantiate();
    const globe: Float64Array = instance.partPositions("eye.globe");
    for (let i: number = 0; i < positions.length; ++i)
      // Preparation quantizes base attributes to single precision for the
      // compact archive: a metre-scale coordinate moves by at most half a
      // binary32 ulp, about 1.2e-7 m. The rigid placement itself reproduces
      // the input within 2.3e-10 m, so 2e-7 admits exactly the quantization.
      assert.ok(Math.abs(globe[i]! - positions[i]!) < 2e-7);
    instance.dispose();
  });

  test("binds the skin to every bone and twist joint and passes model admission", (): void => {
    const prepared = AutoMovieHumanPreparedSkin.prepare(synthetic({
      revision: "synth-v1",
      eyePieces: [
        {
          name: "eye.globe",
          joint: "rightEye",
          positions: [0.08, 1.58, 0.032, 0.09, 1.58, 0.032, 0.08, 1.59, 0.032],
          indices: [0, 1, 2],
        },
        {
          name: "eye.globe.mirror",
          joint: "leftEye",
          positions: [0.08, 1.58, -0.032, 0.09, 1.58, -0.032, 0.08, 1.59, -0.032],
          indices: [0, 1, 2],
        },
      ],
      mouthPieces: [
        { name: "mouth.teeth.upper", joint: "head", material: "human.enamel" },
        { name: "mouth.teeth.lower", joint: "jaw", material: "human.enamel" },
        { name: "mouth.gum.upper", joint: "head", material: "human.gingiva" },
        { name: "mouth.gum.lower", joint: "jaw", material: "human.gingiva" },
        { name: "mouth.tongue", joint: "jaw", material: "human.tongue", chain: "tongue" },
      ].map((carried) => ({
        ...carried,
        positions: [0.09, 1.52, 0.01, 0.1, 1.52, 0.0, 0.09, 1.53, -0.01],
        indices: [0, 1, 2],
      })),
    }));
    const { rig, twists }: IAutoMovieSkinRig = prepared.model.rig!;
    const links: string[] = rig.links.map(({ id }) => id);
    assert.equal(new Set(links).size, links.length);
    // Every link stands at rest once, a parent before its children.
    const placed: string[] = prepared.restBones.map(({ bone }) => bone);
    assert.deepEqual([...placed].sort(), [...links].sort());
    for (const { parent, child } of rig.joints ?? [])
      assert.ok(placed.indexOf(parent) < placed.indexOf(child), child);
    assert.ok(twists!.length > 0);
    const joints: ReadonlySet<string> = new Set(prepared.bodyMesh.skin!.joints);
    const tonguePart = prepared.mouthMeshes.find((part) => part.name === "mouth.tongue")!;
    const tongueHelpers: ReadonlySet<string> = new Set(tonguePart.mesh.skin!.joints);
    // The parts of the tongue carry the tongue alone.
    for (const link of links)
      assert.equal(joints.has(link), !tongueHelpers.has(link), link);
    assert.equal(prepared.eyeMeshes.length, 2);
    assert.equal(prepared.eyeMeshes[0]!.bone, "rightEye");
    assert.equal(prepared.eyeMeshes[1]!.bone, "leftEye");
    // The maxilla carries the upper teeth and gum; the mandible the rest.
    assert.deepEqual(
      prepared.mouthMeshes.map((part) => [part.name, part.bone, part.material]),
      [
        ["mouth.teeth.upper", "head", "human.enamel"],
        ["mouth.teeth.lower", "jaw", "human.enamel"],
        ["mouth.gum.upper", "head", "human.gingiva"],
        ["mouth.gum.lower", "jaw", "human.gingiva"],
        ["mouth.tongue", "jaw", "human.tongue"],
      ],
    );
    // Each part keeps its rest place, skinned wholly to its bone, but the
    // tongue, which its helpers under the jaw share; the lower teeth and gum
    // slide by each jaw channel's target beyond the joint's turn, the tongue by
    // its base. The tube face's ~76 mm tongue subdivides tongueRoot once.
    assert.equal(tongueHelpers.size, 10);
    assert.equal(prepared.tongueMotions.length > 0, true);
    for (const part of prepared.mouthMeshes) {
      // Preparation quantizes base attributes to single precision for the
      // compact archive; the authored coordinate survives as its binary32 value.
      assert.equal(part.mesh.positions[0], Math.fround(0.09));
      const skin = part.mesh.skin!;
      assert.equal(skin.joints[0], part.name === "mouth.tongue" ? "tongueBase" : part.bone);
      const stride: number = part.name === "mouth.tongue" ? 8 : 4;
      assert.equal(skin.influences ?? 4, stride);
      for (let v: number = 0; v < skin.weights.length / stride; ++v) {
        let sum: number = 0;
        for (let k: number = 0; k < stride; ++k) sum += skin.weights[stride * v + k]!;
        assert.ok(Math.abs(sum - 1) < 1e-6);
      }
      if (part.name === "mouth.tongue")
        assert.ok(skin.joints.every((j) => tongueHelpers.has(j)));
      else {
        assert.deepEqual(skin.joints, [part.bone]);
        assert.ok(skin.weights.every((w, k) => w === (k % 4 === 0 ? 1 : 0)));
      }
      if (part.name !== "mouth.tongue")
        assert.equal((part.mesh.targets?.length ?? 0) > 0, part.bone === "jaw");
      else assert.equal(part.mesh.targets?.length ?? 0, 0);
    }
    // Opening and lateral shifts turn the jaw joint; protrusion and lateral shifts
    // slide the tongue's base with it. The tongue's channels move the tongue helpers
    // and the gaze turns the eyes.
    const channels: ReadonlySet<string> = new Set(rig.channels!.map(({ id }) => id));
    // What follows a channel is the first term of its sum.
    const moved: string[][] = rig.couplings!.flatMap((coupling) =>
      coupling.type !== "sum" ? [] : coupling.terms
        .filter(({ coordinate }) => channels.has(coordinate.of))
        .map(({ coordinate }) => [coordinate.of, coupling.terms[0]!.coordinate.of]));
    assert.deepEqual(
      [...new Set(moved.filter(([channel]) => !/^(tongue|eyeLook)/u.test(channel!)).map((pair) => pair.join(" ")))].sort(),
      [
        "jawForward tongueBase",
        "jawLeft jaw",
        "jawLeft tongueBase",
        "jawOpen jaw",
        "jawRight jaw",
        "jawRight tongueBase",
      ],
    );
    assert.ok(
      moved
        .filter(([channel]) => channel!.startsWith("tongue"))
        .every(([, joint]) => tongueHelpers.has(joint!)),
    );
    assert.ok(prepared.jaw.reach > 0 && prepared.jaw.protrusion > 0 && prepared.jaw.lateral > 0);
    const bodyTargets = new Set((prepared.bodyMesh.targets ?? []).map((t) => t.name));
    assert.equal(bodyTargets.size, prepared.bodyMesh.targets?.length, "two targets share a name");

    // Passes full engine model validation (including skin weights, correctives and driven targets).
    const validation = AutoMovieGeometryModelValidationOperations.validateModel({
      model: prepared.model,
    });
    assert.equal(
      validation.success,
      true,
      `model validation failed: ${JSON.stringify(validation)}`,
    );
  });

  test("five successive poses keep the bound rows and corrective targets independent of query order", (): void => {
    const prepared = prepareWithoutContact();
    const mesh = prepared.bodyMesh;
    const weights = Array.from(mesh.skin!.weights);
    const targets = mesh.targets!.map(({ name }) => name);
    const instance = prepared.instantiate();
    try {
      for (const bend of [0, 45, 95, 45, 0]) {
        const pose = { root: null, values: stateHumanValues({ leftLowerArm: { flexion: bend, twist: bend / 2 } }) };
        const fresh = prepared.instantiate();
        try {
          assert.deepEqual(instance.applyPose(pose).warnings, fresh.applyPose(pose).warnings);
          const actual = instance.positions().slice();
          const expected = fresh.morphWeights();
          assert.equal(expected.length, targets.length);
          assert.deepEqual(actual, fresh.positions());
          assert.deepEqual(instance.morphWeights(), expected);
          assert.deepEqual(instance.missed(), fresh.missed());
        } finally {
          fresh.dispose();
        }
      }
      assert.deepEqual(Array.from(mesh.skin!.weights), weights);
      assert.deepEqual(mesh.targets!.map(({ name }) => name), targets);
    } finally {
      instance.dispose();
    }
  });

  test("zero pose reproduces exact rest mesh and mirrored poses preserve exact bilateral symmetry", (): void => {
    const prepared: IAutoMovieHumanPreparedSkin = prepareWithoutContact();
    // The folds are laid by rays from each joint, so only the weights and
    // joints are symmetric to the last bit.
    const { correctives, ...plain }: IAutoMovieMeshSkin = prepared.bodyMesh.skin!;
    assert.ok(correctives !== undefined);
    const inst = createHumanSkinInstance(
      { ...prepared, bodyMesh: { ...prepared.bodyMesh, skin: plain } },
      undefined,
    );
    const expectRest = (rest: ArrayLike<number>): void => {
      const original = prepared.bodyMesh.positions;
      assert.equal(rest.length, original.length);
      for (let i = 0; i < original.length; ++i)
        assert.ok(Object.is(rest[i], original[i]), "zero pose drift at scalar " + i);
    };
    expectRest(inst.positions());
    expectRest(prepared.instantiate().positions());

    // Apply symmetric bilateral pose across arms, elbows, hips, knees, ankles and fingers.
    const symPose: IAutoMovieRigPose = {
      root: null,
      values: stateHumanValues({
        // The swing aside and the twist of a left arm rise against those of a right one.
        leftUpperArm: { x: 60, y: -50, twist: -40 },
        rightUpperArm: { x: 60, y: 50, twist: 40 },
        leftLowerArm: { flexion: 95, twist: 50 },
        rightLowerArm: { flexion: 95, twist: 50 },
        leftUpperLeg: { flexion: 75, abduction: 30, twist: -20 },
        rightUpperLeg: { flexion: 75, abduction: 30, twist: -20 },
        leftLowerLeg: { flexion: 100 },
        rightLowerLeg: { flexion: 100 },
        leftIndexProximal: { flexion: 70 },
        rightIndexProximal: { flexion: 70 },
      }),
    };
    const res = inst.applyPose(symPose);
    assert.equal(res.success, true);
    const posed = inst.positions();

    // Each side's tubes list their vertices in the same order.
    const { owners, coordinates }: ReturnType<typeof syntheticMesh> = syntheticMesh();
    const firstOf = (name: string): number => {
      const owner: number = owners.indexOf(name);
      for (let v: number = 0; ; ++v) if (coordinates[3 * v] === owner) return v;
    };
    let worst: number = 0;
    for (const name of owners) {
      if (!owners.includes(`${name}.mirror`)) continue;
      const owner: number = owners.indexOf(name);
      const r: number = firstOf(name);
      const l: number = firstOf(`${name}.mirror`);
      for (let k: number = 0; coordinates[3 * (r + k)] === owner; ++k)
        worst = Math.max(
          worst,
          Math.abs(posed[3 * (l + k)]! - posed[3 * (r + k)]!),
          Math.abs(posed[3 * (l + k) + 1]! - posed[3 * (r + k) + 1]!),
          Math.abs(posed[3 * (l + k) + 2]! + posed[3 * (r + k) + 2]!),
        );
    }
    assert.ok(worst < 1e-10, `a mirrored pair differs by ${worst} m`);

    // Return to neutral restores exact rest coordinates.
    assert.equal(
      inst.applyPose({ root: null, values: [] }).success,
      true,
    );
    expectRest(inst.positions());
  });

  test("a gaze channel turns its eye and weighs a shape of its name", (): void => {
    const prepared: IAutoMovieHumanPreparedSkin = prepareWithoutContact();
    // Supply matching morph names independently of the synthetic landmarks.
    const targets: IAutoMovieMeshMorphTarget[] = [
      "eyeLookDownLeft",
      "mouthSmileRight",
    ].map(
      (name: string): IAutoMovieMeshMorphTarget => ({
        name,
        indices: [upperLip],
        positions: [0, 0.001, 0],
        normals: null,
      }),
    );
    const instance: IAutoMovieHumanSkinInstance = createHumanSkinInstance(
      { ...prepared, bodyMesh: { ...prepared.bodyMesh, targets } },
      undefined,
    );
    const eye: number = prepared.restBones.findIndex(
      (bone: IAutoMovieResolvedBone): boolean => bone.bone === "leftEye",
    );
    assert.ok(eye >= 0);
    assert.ok(
      instance.patch({
        values: stateHumanValues({ eyeLookDownLeft: 1, mouthSmileRight: 0.5 }),
      }).success,
    );
    assert.notDeepEqual(
      instance.resolvedBones()[eye]!.worldRotation,
      prepared.restBones[eye]!.worldRotation,
    );
    assert.deepEqual(instance.morphWeights(), [1, 0.5]);
    instance.dispose();
  });

  test("upper lip and lower lip keep distinct weights and separate when jaw opens", (): void => {
    const prepared: IAutoMovieHumanPreparedSkin = prepareSyntheticSkin();
    const inst = prepared.instantiate();
    const restPos = Float64Array.from(inst.positions());
    const res = inst.applyPose({
      root: null,
      values: stateHumanValues({ jaw: { flexion: 30 } }),
    });
    assert.equal(res.success, true);
    const openPos = inst.positions();
    // The jaw's weight at each lip carried onto the face skin.
    const skin = prepared.bodyMesh.skin!;
    const stride: number = skin.influences ?? 4;
    const jawWeight = (v: number): number => {
      let sum: number = 0;
      for (let k: number = stride * v; k < stride * (v + 1); ++k)
        if (skin.joints[skin.boneIndices[k]!] === "jaw") sum += skin.weights[k]!;
      return sum;
    };
    const lowerDrop: number =
      restPos[lowerLip * 3 + 1]! - openPos[lowerLip * 3 + 1]!;
    assert.equal(jawWeight(upperLip), 0, "the upper lip rides the head");
    assert.ok(lowerDrop > 0.015, `lower lip must drop with jaw, dropped ${lowerDrop} m`);
  });

  test("two interleaved instances pose independently with atomic rollback, disposal and zero warm regen", (): void => {
    const prepared = AutoMovieHumanPreparedSkin.prepare(synthetic({}, 1.12));
    const a = prepared.instantiate();
    const b = prepared.instantiate();

    const snapA0 = a.snapshot();
    assert.equal(
      a.applyPose({
        root: null,
        values: stateHumanValues({ leftUpperArm: { x: 80, y: -30, twist: 0 } }),
      }).success,
      true,
    );
    assert.equal(
      b.applyPose({
        root: null,
        values: stateHumanValues({ rightUpperLeg: { flexion: 90 } }),
      }).success,
      true,
    );

    const posA = Float64Array.from(a.positions());
    const posB = Float64Array.from(b.positions());
    // The left arm moved on A and stayed on B.
    let apart: number = 0;
    for (let v: number = 0; v < posA.length / 3; ++v)
      if (prepared.coordinate(v).owner === "hand.mirror")
        apart = Math.max(apart, AutoMovieGeometryMath.hypot(
          posA[3 * v]! - posB[3 * v]!,
          posA[3 * v + 1]! - posB[3 * v + 1]!,
          posA[3 * v + 2]! - posB[3 * v + 2]!,
        ));
    assert.ok(apart > 0.1, "instances A and B must differ");

    // A pose past a limit is drawn at the limit, and that is told.
    const bent: IAutoMovieRigPose = a.snapshot().pose;
    const revBefore = a.poseRevision;
    const past = a.applyPose({ root: null, values: stateHumanValues({ leftLowerLeg: { flexion: 300 } }) });
    assert.ok(past.success);
    assert.equal(past.value.revision, revBefore + 1);
    assert.deepEqual(past.warnings?.map(({ path, severity, value }) => [path, severity, value]), [["$input.values", "warning", 300]]);
    assert.match(past.warnings![0]!.reason, /leftLowerLeg/u);
    assert.notDeepEqual(Float64Array.from(a.positions()), posA);
    assert.ok(a.applyPose(bent).success);
    assert.deepEqual(Float64Array.from(a.positions()), posA);

    // A value that the skin cannot follow changes nothing that is drawn. This fixture has no eye
    // pieces from which to derive lids.
    for (const [name, stated] of [
      ["jaw_open_corrective", 0.5],
      ["blink", 0.5],
      ["leftUpperLid", { flexion: 10 }],
    ] as const) {
      const update = a.patch({ values: stateHumanValues({ [name]: stated }) });
      assert.ok(update.success);
      assert.deepEqual(update.warnings?.map(({ path }) => path), ["$input.values"]);
      assert.match(update.warnings![0]!.reason, new RegExp(name, "u"));
      assert.deepEqual(Float64Array.from(a.positions()), posA);
      assert.ok(a.applyPose(bent).success);
    }

    // Restore snapshot brings A back to neutral.
    assert.equal(a.restore(snapA0).success, true);
    a.resolvedBones().forEach(({ bone, worldPosition, worldRotation }, i): void => {
      const still = prepared.restBones[i]!;
      const off: number = Math.max(
        AutoMovieGeometryVector3.distance(worldPosition, still.worldPosition),
        1 - Math.abs(worldRotation.x * still.worldRotation.x + worldRotation.y * still.worldRotation.y +
          worldRotation.z * still.worldRotation.z + worldRotation.w * still.worldRotation.w),
      );
      assert.ok(off < 1e-12, `${bone}: ${off}`);
    });
    const { targets = [] } = prepared.bodyMesh;
    assert.deepEqual(a.morphWeights().flatMap((weight, i) => weight === 0 ? [] : [[targets[i]!.name, weight]]), []);
    const offs: number[] = Array.from(a.positions(), (at, i) => Math.abs(at - prepared.bodyMesh.positions[i]!));
    const most: number = offs.reduce((best, off, i) => off > offs[best]! ? i : best, 0);
    const fresh: number = Math.abs(prepared.instantiate().positions()[most]! - prepared.bodyMesh.positions[most]!);
    assert.ok(offs[most]! < 1e-12, `${offs.filter((off) => off >= 1e-12).length} numbers, the most on axis ${most % 3} of vertex ${Math.floor(most / 3)}, ${JSON.stringify(prepared.coordinate(Math.floor(most / 3)))}: ${offs[most]!}, ${fresh} on a new instance`);

    // Disposal blocks subsequent reads and updates on A without affecting B.
    a.dispose();
    assert.equal(a.disposed, true);
    assert.throws(() => a.positions(), /disposed/);
    assert.equal(a.applyPose(snapA0.pose).success, false);
    assert.equal(b.disposed, false);
    assert.equal(b.positions().length, prepared.bodyMesh.positions.length);
    b.dispose();
  });

  test("keeps a root of its own, and a patch without one leaves it", (): void => {
    const instance: IAutoMovieHumanSkinInstance = prepareSyntheticSkin().instantiate();
    const position: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
    const rotation = { x: 0, y: 0, z: 0, w: 1 };
    assert.ok(instance.patch({ root: { position, rotation } }).success);
    position.x = 0;
    assert.ok(instance.patch({ values: stateHumanValues({ jawOpen: 1 }) }).success);
    assert.deepEqual(instance.snapshot().pose, {
      root: { position: { x: 1, y: 2, z: 3 }, rotation },
      values: stateHumanValues({ jawOpen: 1 }),
    });
    assert.deepEqual(instance.resolvedBones()[0]!.worldPosition, { x: 1, y: 2, z: 3 });
    assert.ok(instance.patch({ root: null }).success);
    assert.equal(instance.snapshot().pose.root, null);
    instance.dispose();
  });

  test("skins every located vertex onto its posed and expressed position", (): void => {
    const prepared: IAutoMovieHumanPreparedSkin = bindHumanTube(true).skin;
    const undriven: IAutoMovieMeshMorphTarget | undefined = (
      prepared.bodyMesh.targets ?? []
    ).find(
      (t: IAutoMovieMeshMorphTarget): boolean =>
        t.weight === undefined && t.name !== "jawOpen",
    );
    assert.ok(undriven !== undefined, "the tube carries an undriven target");
    const instance: IAutoMovieHumanSkinInstance = prepared.instantiate();
    assert.equal(
      instance.patch({
        values: stateHumanValues({
          head: { flexion: 20, abduction: 10, twist: -15 },
          leftUpperArm: { x: 70, y: -40, twist: -20 },
          jawOpen: 0.6,
          [undriven.name]: 0.8,
        }),
      }).success,
      true,
    );
    const posed: Float64Array = instance.positions();
    let worst: number = 0;
    for (let v: number = 0; v < posed.length / 3; ++v) {
      const located: IAutoMovieHumanSkinPoint = prepared.locate(
        prepared.coordinate(v),
      );
      const point: IAutoMovieVector3 = instance.skinPoint(located);
      worst = Math.max(
        worst,
        AutoMovieGeometryMath.hypot(
          point.x - posed[3 * v]!,
          point.y - posed[3 * v + 1]!,
          point.z - posed[3 * v + 2]!,
        ),
      );
    }
    assert.ok(worst <= 1e-9, `a vertex skins ${worst} m off its located point`);
    instance.dispose();
  });

  test("overlapping raw targets and posed normals match independent rest surfaces", (): void => {
    const readers = [1, 2].map((scale: number) => {
      const { positions, indices } = syntheticMesh(scale);
      const mesh = { positions, indices, normals: smoothSkinNormals(positions, indices) };
      const builds: number[] = [];
      const shared = prepareHumanTargetShape(mesh, ({ counts }) => builds.push(counts!.fanIndices!));
      assert.deepEqual(builds, []);
      return { mesh, builds, shared };
    });
    for (const moved of [[0, 1], [1, 2], [upperLip], [], [2, 1], [1, 0], [0, 1]]) {
      for (const { mesh, shared, builds } of readers) {
        const shift = new Float64Array(mesh.positions.length);
        for (const v of moved) shift[3 * v + 1] = 0.01;
        function sample(read: typeof shared) {
          let placed: number = 0;
          let turned: number = 0;
          const direct = read(shift, moved);
          const posed = read(shift, moved, {
            at(v, out): void {
              ++placed;
              const k: number = 3 * v;
              out[0] = mesh.positions[k]!;
              out[1] = mesh.positions[k + 1]! + shift[k + 1]!;
              out[2] = mesh.positions[k + 2]! + mesh.positions[k]! / 4;
            },
            back(_v, normal, out): void {
              ++turned;
              out[0] = normal[0]! + normal[2]! / 4;
              out[1] = normal[1]!;
              out[2] = normal[2]!;
            },
          });
          return { direct, posed, placed, turned };
        }
        const fresh = sample(AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape(mesh));
        if (moved.length) assert.ok(fresh.placed > 0 && fresh.turned > 0);
        assert.deepEqual(sample(shared), fresh);
        assert.deepEqual(builds, [mesh.indices.length]);
      }
    }
  });

  test("fresh and kept hinge contacts report measured and unknown intervals once per side", () => {
    let kept: Buffer | undefined;
    let contacts = 0;
    const prepare = () => AutoMovieHumanPreparedSkin.prepare(synthetic({
      keep: <I, O>(stage: string, run: (input: I) => O, input: I): O => {
        if (stage !== "contact") return run(input);
        if (kept) return deserialize(kept) as O;
        ++contacts;
        const answer = run(input);
        const sample = { from: 10, to: 20, tolerance: 0.00025 };
        const result = { ...answer, missed: [
          { ...sample, bone: "leftLowerArm", distance: 0.00125 },
          { ...sample, bone: "rightLowerArm", distance: Infinity },
        ] };
        kept = serialize(result);
        return result;
      },
    })).constructionDiagnostics.filter(({ contract }) => contract.includes("baked contact"));
    const fresh = prepare();
    assert.equal(fresh.length, 2);
    assert.match(fresh[0]!.detail, /10 and 20 degrees.*leftLowerArm.*sampled or estimated.*1\.25 mm.*0\.25 mm/u);
    assert.match(fresh[0]!.detail, /error at other angles is unknown/u);
    assert.match(fresh[1]!.detail, /rightLowerArm.*no angle was sampled.*unknown.*0\.25 mm/u);
    assert.deepEqual(prepare(), fresh);
    assert.equal(contacts, 1);
  });

  test("a preparation that finds its stages kept gives the same archive", (): void => {
    const kept: Map<string, Buffer> = new Map();
    const ran: string[] = [];
    const builds: number[][] = [];
    const triangleCounts: number[] = [];
    const archive = (): Uint8Array => {
      const copies: number[] = [];
      builds.push(copies);
      const prepared: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(synthetic({
        onSubStage({ subStage, counts }): void {
          if (subStage === "targetShapeFan") copies.push(counts!.fanIndices!);
        },
        // An answer returns as a file would give it, and the input is what it was then.
        keep: <I, O>(stage: string, run: (input: I) => O, input: I): O => {
          const name: string = createHash("sha256")
            .update(AutoMovieGeometrySkinKeys.describe([stage, input]))
            .digest("hex");
          const known: Buffer | undefined = kept.get(name);
          if (known !== undefined) return deserialize(known) as O;
          ran.push(stage);
          const answer: O = run(input);
          kept.set(name, serialize(answer));
          return answer;
        },
      }));
      triangleCounts.push(prepared.bodyMesh.indices!.length);
      return AutoMovieHumanPreparedSkin.encode(
        prepared, "sha256:" + "0".repeat(64), 64 * 1024 * 1024,
      );
    };
    const first: Uint8Array = archive();
    assert.deepEqual(ran, ["body", "face", "contact"]);
    assert.deepEqual(archive(), first);
    assert.equal(ran.length, 3);
    assert.deepEqual(builds, triangleCounts.map((length) => [length]));
  });

  test.each([false, true])("the body rig uses 8 slots, a rigid blend and twist helpers and preserves its joint palette with contact %s", (contact: boolean): void => {
    const body: AutoMovieHumanPreparedSkin.IConstruction = createHumanTubeConstruction(1, { contact });
    // Enclose the skeleton with a lateral face just beyond each hand.
    // Project the elbow onto it so the skin has a vertex beside the joint.
    const [forward, up] = body.frames.get("forearm")!.origin;
    const x: number = forward / 1000;
    const y: number = up / 1000;
    const mesh: IAutoMovieConstructionRealization.IMesh = {
      owners: ["trunk", "hand", "hand.mirror"],
      positions: [
        -0.5, -2, -0.5, 0.5, -2, -0.5, 0.5, 2, -0.5, -0.5, 2, -0.5,
        -0.5, -2, 0.5, 0.5, -2, 0.5, 0.5, 2, 0.5, -0.5, 2, 0.5,
        x, y, -0.5, x, y, 0.5,
      ],
      indices: [
        0, 3, 8, 3, 2, 8, 2, 1, 8, 1, 0, 8,
        4, 5, 9, 5, 6, 9, 6, 7, 9, 7, 4, 9,
        0, 1, 5, 0, 5, 4, 2, 3, 7, 2, 7, 6,
        1, 2, 6, 1, 6, 5, 3, 0, 4, 3, 4, 7,
      ],
      coordinates: [
        0, 0, 0, 0, 0, 1, 0, 4000, 1, 0, 4000, 0,
        0, 0, 3, 0, 0, 2, 0, 4000, 2, 0, 4000, 3,
        2, 0, 0, 1, 0, 0,
      ],
    };
    const construction: AutoMovieHumanPreparedSkin.IConstruction = { ...body, mesh };
    const prepared: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(construction);
    const skin: IAutoMovieMeshSkin = prepared.bodyMesh.skin!;
    assert.equal(skin.method, "dual-quaternion");
    assert.equal(skin.influences, 8);
    assert.equal(skin.strain, undefined);
    if (!contact) assert.equal(prepared.bodyMesh.contact, undefined);
    assert.equal(
      prepared.model.rig!.twists!.length,
      HUMAN_TWIST_SEGMENTS.flatMap(({ fractions }) => fractions!).length,
    );
    const identity: string = AutoMovieHumanPreparedSkin.identity(construction);
    const maximumBytes: number = 64 * 1024 * 1024;
    const bytes: Uint8Array = AutoMovieHumanPreparedSkin.encode(prepared, identity, maximumBytes);
    const restored: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.decode(
      bytes,
      identity,
      maximumBytes,
    );
    assert.deepEqual(restored.model.rig, prepared.model.rig);
    assert.equal(restored.bodyMesh.skin?.method, "dual-quaternion");
    assert.equal(restored.bodyMesh.skin?.influences, 8);
    assert.equal(restored.bodyMesh.skin?.strain, undefined);
    const stages: string[] = prepared.stages.map(
      (entry: IAutoMovieHumanSkinPreparationStage): string => entry.stage,
    );
    assert.equal(stages.includes("contact"), contact);
    assert.equal(stages.includes("bodyStrain"), false);
    assert.equal(stages.at(-1), "model");
    const start: number = stages.indexOf("normals");
    assert.deepEqual(stages.slice(start, start + 3), [
      "normals",
      "bodyWeights",
      "bodyCorrectives",
    ]);
    const { correctives }: IAutoMovieMeshSkin = skin;
    assert.ok(correctives !== undefined);
    assert.deepEqual(restored.bodyMesh.skin?.correctives, correctives);
    const influences: number = skin.influences ?? 4;
    for (let i: number = 0; i < skin.weights.length; i += influences) {
      let sum: number = 0;
      for (let k: number = i; k < i + influences; ++k) {
        assert.ok(skin.joints[skin.boneIndices[k]!] !== undefined);
        sum += skin.weights[k]!;
      }
      // Weights quantize to binary32 once at preparation for the compact
      // archive. Eight slots round by at most one half-ulp each, under 5e-7
      // in total; admission tolerates 1e-6.
      assert.ok(Math.abs(sum - 1) < 1e-6);
    }
    const instance: IAutoMovieHumanSkinInstance = prepared.instantiate();
    const loaded: IAutoMovieHumanSkinInstance = restored.instantiate();
    for (const pose of [instance, loaded])
      assert.ok(pose.patch({
        values: stateHumanValues({ leftUpperArm: { x: 70, y: -40, twist: -20 } }),
      }).success);
    const positions: Float64Array = instance.positions();
    assert.deepEqual(loaded.positions(), positions);
    loaded.dispose();
    assert.equal(positions.length, prepared.bodyMesh.positions.length);
    // The left arm carries its elbow sample at vertex 8.
    assert.ok(AutoMovieGeometryMath.hypot(
      positions[24]! - x,
      positions[25]! - y,
      positions[26]! + 0.5,
    ) > 1e-6);
    instance.dispose();
  });
});

test("preparation and archive preserve a person whose sides differ and tell their edited bind", (): void => {
  const body: AutoMovieHumanPreparedSkin.IConstruction = createHumanTubeConstruction(1, { contact: false });
  // The bind counts to the left, up and forward in metres.
  const shifts: ReadonlyMap<string, IAutoMovieVector3> = new Map([
    ["leftLowerArm", { x: 0.01, y: 0.07, z: 0.03 }],
    ["leftEye", { x: -0.001, y: -0.001, z: -0.001 }],
  ]);
  const edited: AutoMovieHumanPreparedSkin.IConstruction = {
    ...body,
    bind: body.bind.map((line) => ({
      ...line,
      stations: line.stations.map((station) => {
        const shift: IAutoMovieVector3 | undefined = station.joints.map((joint) => shifts.get(joint)).find(Boolean);
        return shift ? { ...station, position: AutoMovieGeometryVector3.add(station.position, shift) } : station;
      }),
    })),
  };
  const symmetric: string = AutoMovieHumanPreparedSkin.identity(body);
  const identity: string = AutoMovieHumanPreparedSkin.identity(edited);
  assert.notEqual(identity, symmetric);
  const plain: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(body);
  const prepared: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(edited);
  const maximum: number = 64 * 1024 * 1024;
  const bytes: Uint8Array = AutoMovieHumanPreparedSkin.encode(prepared, identity, maximum);
  const loaded: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.decode(bytes, identity, maximum);
  assert.throws(() => AutoMovieHumanPreparedSkin.decode(bytes, symmetric, maximum));
  const stance = { coordinate: { of: "rightLowerArm", axis: "flexion" }, value: 35 } as const;
  const live = prepared.instantiate();
  const restored = loaded.instantiate();
  try {
    assert.deepEqual(loaded.bodyMesh.positions, prepared.bodyMesh.positions);
    assert.deepEqual(loaded.bodyMesh.indices, prepared.bodyMesh.indices);
    for (const instance of [live, restored]) {
      assert.ok(instance.applyPose({ root: null, values: [stance] }).success);
      assert.equal(instance.valueOf(stance.coordinate), 35);
    }
    assert.deepEqual(restored.positions(), live.positions());
    assert.deepEqual(restored.resolvedBones(), live.resolvedBones());
  } finally {
    live.dispose();
    restored.dispose();
  }
  const placeOf = (skin: IAutoMovieHumanPreparedSkin, name: string): IAutoMovieVector3 =>
    skin.restBones.find(({ bone }) => bone === name)!.worldPosition;
  for (const skin of [prepared, loaded])
    for (const name of ["leftLowerArm", "rightLowerArm", "leftEye", "rightEye"]) {
      const { x, y, z }: IAutoMovieVector3 = shifts.get(name) ?? { x: 0, y: 0, z: 0 };
      const at: IAutoMovieVector3 = AutoMovieGeometryVector3.add(placeOf(plain, name), { x: z, y, z: -x });
      assert.ok(AutoMovieGeometryVector3.distance(placeOf(skin, name), at) < 1e-12, name);
    }
});

for (const count of [16, 32])
  test(`A rigid globe needs no discarded skin or joint scans for ${count} vertices`, (): void => {
    let scans: number = 0;
    class Palette extends Map<string, number> {
      public override keys(): MapIterator<string> {
        ++scans;
        return super.keys();
      }
    }
    const palette = new Palette([["rightEye", 0], ["head", 1]]);
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const positions = Array.from({ length: count }, (_, i) => [i % 2, i >> 1, -0]).flat();
    const indices = Array.from({ length: count - 2 }, (_, i) =>
      i % 2 ? [i, i + 2, i + 1] : [i, i + 1, i + 2]).flat();
    const piece = { name: "globe", joint: "rightEye" as const, positions, indices };
    const mesh = bindHumanSkinPiece.globe(piece, palette, notes);
    assert.ok(mesh);
    assert.deepEqual(mesh.positions, positions);
    assert.deepEqual(mesh.indices, indices);
    assert.notEqual(mesh.positions, positions);
    assert.notEqual(mesh.indices, indices);
    assert.deepEqual(mesh.normals, smoothSkinNormals(positions, indices));
    assert.ok(mesh.normals?.every((x, i) => x === (i % 3 === 2 ? 1 : 0)));
    assert.deepEqual(notes, []);
    palette.delete("rightEye");
    assert.equal(bindHumanSkinPiece.globe(piece, palette, notes), undefined);
    assert.deepEqual(notes, [{
      node: "globe", contract: "a piece hangs from a link of the skin",
      detail: "The skin has no link rightEye, so globe is left out.",
    }]);
    palette.set("rightEye", 2);
    mesh.positions[0] = 5;
    mesh.indices![0] = 2;
    const again = bindHumanSkinPiece.globe(piece, palette, notes);
    assert.deepEqual(again?.positions, positions);
    assert.deepEqual(again?.indices, indices);
    assert.equal(notes.length, 1);
    const slots = (mesh.skin?.boneIndices.length ?? 0) + (mesh.skin?.weights.length ?? 0);
    assert.deepEqual({ scans, slots }, { scans: 0, slots: 0 });
  });
