import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, test } from "vitest";
import { AutoMovieGeometryModelValidationOperations as Validation } from "@automovie/geometry";
import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHelperPose,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSkinInstance,
  IAutoMovieHumanSkinInstanceSnapshot,
  IAutoMovieHumanSkinPoint,
  IAutoMovieHumanSkinPreparationStage,
  IAutoMovieHumanToothPlacement,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkin,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { humanSegmentFrameMirror } from "../kinematics/segment-frame/humanSegmentFrameMirror";
import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../test/skin-rig/createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "../test/skin-rig/createHumanSkinTubeMesh";
import type { IHumanSkinTube } from "../test/skin-rig/IHumanSkinTube";
import { prepareHumanSkinTube } from "../test/skin-rig/prepareHumanSkinTube";
import { createHumanSkinInstance } from "./createHumanSkinInstance";
import { humanJawAngles } from "./humanJawAngles";
import { prepareHumanSkin } from "./prepareHumanSkin";

/** Read a target's position delta at a vertex from its sparse or dense form. */
function targetDelta(
  target: IAutoMovieMeshMorphTarget,
  vertex: number,
): [number, number, number] {
  const k: number =
    target.indices === undefined || target.indices === null
      ? vertex
      : target.indices.indexOf(vertex);
  if (k === -1) return [0, 0, 0];
  return [
    target.positions[3 * k]!,
    target.positions[3 * k + 1]!,
    target.positions[3 * k + 2]!,
  ];
}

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

describe("prepareHumanSkin universal anatomical invariants", (): void => {
  const lowerLip: number = createHumanSkinTubeMesh().positions.length / 3 + 3;
  const upperLip: number = lowerLip - 3;
  let skin: IAutoMovieHumanPreparedSkin | undefined;
  function prepareSyntheticSkin(): IAutoMovieHumanPreparedSkin {
    return skin ??= prepareHumanSkin(
      syntheticMesh(),
      createHumanSkinTubeFrames(),
      createHumanSkinTubeFace(),
    );
  }

  test("trimming away a vertex preserves the surface and its attachment chart", (): void => {
    const source: ReturnType<typeof syntheticMesh> = syntheticMesh();
    const trimmed: ReturnType<typeof syntheticMesh> = syntheticMesh();
    trimmed.positions.splice(3, 0, 0.04, 1.35, 0.14);
    trimmed.coordinates.splice(3, 0, 0, 900, Math.PI / 3);
    trimmed.indices = trimmed.indices.map((v: number): number => v === 0 ? 0 : v + 1);
    const original: typeof trimmed = structuredClone(trimmed);
    const frames: ReturnType<typeof createHumanSkinTubeFrames> = createHumanSkinTubeFrames();
    const options: AutoMovieHumanPreparedSkin.IPrepareOptions = {
      ...createHumanSkinTubeFace(), contact: false,
    };
    const left: IAutoMovieHumanPreparedSkin = prepareHumanSkin(source, frames, options);
    const right: IAutoMovieHumanPreparedSkin = prepareHumanSkin(trimmed, frames, options);
    assert.deepEqual(trimmed, original);
    const end: number = right.coordinate(upperLip).station;
    assert.ok(Math.abs(end - 1) < 1e-12, `upper lip station ${end}`);
    assert.deepEqual(right.bodyMesh.indices, source.indices);
    // Preparation quantizes base attributes to single precision for the
    // compact archive; compare against the exactly quantized source.
    assert.deepEqual(
      right.bodyMesh.positions,
      source.positions.map((v: number): number => Math.fround(v)),
    );
    const a: IAutoMovieHumanSkinInstance = left.instantiate();
    const b: IAutoMovieHumanSkinInstance = right.instantiate();
    try {
      for (const instance of [a, b])
        assert.ok(instance.patch({ expressionWeights: { jawOpen: 0.5 } }).success);
      const expected: Float64Array = a.positions();
      for (let v: number = 0; v < expected.length / 3; ++v) {
        const address: ReturnType<typeof left.coordinate> = left.coordinate(v);
        const current: typeof address = right.coordinate(v);
        assert.equal(current.owner, address.owner);
        assert.ok(Math.abs(current.station - address.station) < 1e-12);
        assert.ok(Math.abs(current.phase - address.phase) < 1e-12);
        const point: IAutoMovieVector3 = b.skinPoint(right.locate(address));
        assert.ok(Math.hypot(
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
    const prepared: IAutoMovieHumanPreparedSkin = prepareHumanSkin(
      syntheticMesh(),
      createHumanSkinTubeFrames(),
      {
        ...createHumanSkinTubeFace(),
        contact: false,
        onContactProgress: (): never => assert.fail("Contact is disabled"),
        onStage: (stage: IAutoMovieHumanSkinPreparationStage): void => {
          events.push({ ...stage });
          stage.milliseconds = -1;
        },
      },
    );
    assert.deepEqual(events, prepared.stages);
    assert.equal(events[0]!.stage, "skeleton");
    assert.equal(events.at(-1)!.stage, "model");
    for (const event of events) {
      assert.notEqual(event.stage, "contact");
      assert.ok(event.milliseconds >= 0);
    }
  });

  test("prepares a single right globe without a left piece", (): void => {
    const positions: number[] = [0.08, 1.58, 0.032, 0.09, 1.58, 0.032, 0.08, 1.59, 0.032];
    const prepared: IAutoMovieHumanPreparedSkin = prepareHumanSkin(
      syntheticMesh(),
      createHumanSkinTubeFrames(),
      {
        ...createHumanSkinTubeFace(),
        eyePieces: [{ name: "eye.globe", positions, indices: [0, 1, 2] }],
      },
    );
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

  test("derives all 55 humanoid bones and 32 twist joints and passes model admission", (): void => {
    const prepared = prepareHumanSkin(syntheticMesh(1), createHumanSkinTubeFrames(1), {
      ...createHumanSkinTubeFace(1),
      revision: "synth-v1",
      eyePieces: [
        {
          name: "eye.globe",
          positions: [0.08, 1.58, 0.032, 0.09, 1.58, 0.032, 0.08, 1.59, 0.032],
          indices: [0, 1, 2],
        },
        {
          name: "eye.globe.mirror",
          positions: [0.08, 1.58, -0.032, 0.09, 1.58, -0.032, 0.08, 1.59, -0.032],
          indices: [0, 1, 2],
        },
      ],
      mouthPieces: [
        "mouth.teeth.upper",
        "mouth.teeth.lower",
        "mouth.gum.upper",
        "mouth.gum.lower",
        "mouth.tongue",
      ].map((name: string) => ({
        name,
        positions: [0.09, 1.52, 0.01, 0.1, 1.52, 0.0, 0.09, 1.53, -0.01],
        indices: [0, 1, 2],
      })),
    });
    assert.equal(prepared.skeleton.bones.length, 55);
    assert.equal(prepared.bodyMesh.skin!.rollHelpers, undefined);
    assert.equal(
      prepared.skeleton.helpers!.filter(({ segmentTwist }): boolean => !!segmentTwist).length,
      32,
    );
    // Lid helpers follow the bones and the twist joints.
    assert.ok(prepared.bodyMesh.skin!.joints.length >= 55 + 32);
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
    // tongue, which its helpers under the jaw share; a lower part slides by
    // each jaw channel's target beyond the joint's turn.
    const tongueHelpers = new Set<string>(
      (prepared.skeleton.helpers ?? [])
        .filter((h) => h.bone.toLowerCase().includes("tongue"))
        .map((h) => h.bone),
    );
    assert.equal(tongueHelpers.size, 11);
    assert.equal(prepared.tongueMotions.length > 0, true);
    for (const part of prepared.mouthMeshes) {
      // Preparation quantizes base attributes to single precision for the
      // compact archive; the authored coordinate survives as its binary32 value.
      assert.equal(part.mesh.positions[0], Math.fround(0.09));
      const skin = part.mesh.skin!;
      assert.equal(skin.joints[0], part.bone);
      for (let v: number = 0; v < skin.weights.length / 4; ++v) {
        let sum: number = 0;
        for (let k: number = 0; k < 4; ++k) sum += skin.weights[4 * v + k]!;
        assert.ok(Math.abs(sum - 1) < 1e-6);
      }
      if (part.name === "mouth.tongue")
        assert.ok(skin.joints.slice(1).every((j) => tongueHelpers.has(j)));
      else {
        assert.deepEqual(skin.joints, [part.bone]);
        assert.ok(skin.weights.every((w, k) => w === (k % 4 === 0 ? 1 : 0)));
      }
      assert.equal((part.mesh.targets?.length ?? 0) > 0, part.bone === "jaw");
    }
    // Every ARKit jaw channel turns the jaw joint; tongueOut moves the tongue
    // helpers.
    assert.deepEqual(
      prepared.model.expressionJoints!
        .filter((j) => j.channel !== "tongueOut")
        .map((j) => [j.channel, j.joint])
        .sort(),
      [
        ["jawForward", "jaw"],
        ["jawLeft", "jaw"],
        ["jawOpen", "jaw"],
        ["jawRight", "jaw"],
      ],
    );
    assert.ok(
      prepared.model.expressionJoints!
        .filter((j) => j.channel === "tongueOut")
        .every((j) => tongueHelpers.has(j.joint)),
    );
    assert.ok(prepared.jaw.reach > 0 && prepared.jaw.protrusion > 0 && prepared.jaw.lateral > 0);
    // Every viseme but sil turns the jaw joint, and the consonants that close
    // the tongue on the roof move its helpers.
    const visemeJoints = prepared.model.visemeJoints!;
    assert.deepEqual(
      [...new Set(visemeJoints.filter((j) => j.joint === "jaw").map((j) => j.viseme))].sort(),
      ["CH", "DD", "E", "FF", "I", "O", "PP", "RR", "SS", "TH", "U", "aa", "kk", "nn"],
    );
    assert.deepEqual(
      [...new Set(visemeJoints.filter((j) => j.joint !== "jaw").map((j) => j.viseme))].sort(),
      ["CH", "DD", "RR", "SS", "TH", "kk", "nn"],
    );
    assert.ok(
      visemeJoints.filter((j) => j.joint !== "jaw").every((j) => tongueHelpers.has(j.joint)),
    );
    // Each viseme keeps its own target on the face.
    const bodyTargets = new Set((prepared.bodyMesh.targets ?? []).map((t) => t.name));
    for (const viseme of ["aa", "PP", "TH", "kk", "U"])
      assert.ok(bodyTargets.has(`viseme_${viseme}`), `viseme_${viseme}`);

    // Passes full engine model validation (including skin weights, correctives and driven targets).
    const validation = Validation.validateModel({
      model: prepared.model,
    });
    assert.equal(
      validation.success,
      true,
      `model validation failed: ${JSON.stringify(validation)}`,
    );
  });

  test("zero pose reproduces exact rest mesh and mirrored poses preserve exact bilateral symmetry", (): void => {
    const prepared: IAutoMovieHumanPreparedSkin = prepareHumanSkin(
      syntheticMesh(),
      createHumanSkinTubeFrames(),
      { ...createHumanSkinTubeFace(), contact: false },
    );
    // SOMA-X learned each side of its corrective network apart, so only the
    // weights and joints are symmetric.
    const { correctives, ...plain }: IAutoMovieMeshSkin = prepared.bodyMesh.skin!;
    assert.ok(correctives !== undefined);
    const inst = createHumanSkinInstance(
      { ...prepared, bodyMesh: { ...prepared.bodyMesh, skin: plain } },
      undefined,
    );
    const restOut: Float64Array = Float64Array.from(inst.positions());
    for (const rest of [restOut, prepared.instantiate().positions()])
      for (let i: number = 0; i < rest.length; ++i)
        assert.ok(
          Math.abs(rest[i]! - prepared.bodyMesh.positions[i]!) < 1e-12,
          `zero pose drift at scalar ${i}`,
        );

    // Apply symmetric bilateral pose across arms, elbows, hips, knees, ankles and fingers.
    const symPose: IAutoMoviePose = {
      skeleton: prepared.skeleton.id,
      root: null,
      joints: [
        { bone: "leftUpperArm", flexion: 60, abduction: 80, twist: 40 },
        { bone: "rightUpperArm", flexion: 60, abduction: 80, twist: 40 },
        { bone: "leftLowerArm", flexion: 95, abduction: 0, twist: 50 },
        { bone: "rightLowerArm", flexion: 95, abduction: 0, twist: 50 },
        { bone: "leftUpperLeg", flexion: 75, abduction: 30, twist: -20 },
        { bone: "rightUpperLeg", flexion: 75, abduction: 30, twist: -20 },
        { bone: "leftLowerLeg", flexion: 100, abduction: 0, twist: 0 },
        { bone: "rightLowerLeg", flexion: 100, abduction: 0, twist: 0 },
        { bone: "leftIndexProximal", flexion: 70, abduction: 0, twist: 0 },
        { bone: "rightIndexProximal", flexion: 70, abduction: 0, twist: 0 },
      ],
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

    // Seam copies stay 0.000 mm apart under an extreme pose.
    const seams: Map<string, number> = new Map();
    let copies: number = 0;
    for (let v: number = 0; v < posed.length / 3; ++v) {
      const key: string = `${restOut[3 * v]},${restOut[3 * v + 1]},${restOut[3 * v + 2]}`;
      const first: number | undefined = seams.get(key);
      if (first === undefined) {
        seams.set(key, v);
        continue;
      }
      ++copies;
      const gap: number = Math.hypot(
        posed[3 * first]! - posed[3 * v]!,
        posed[3 * first + 1]! - posed[3 * v + 1]!,
        posed[3 * first + 2]! - posed[3 * v + 2]!,
      );
      assert.ok(gap < 1e-12, `seam pair (${first},${v}) split by ${gap} m`);
    }
    assert.ok(copies > 0);

    // Return to neutral restores exact rest coordinates.
    assert.equal(
      inst.applyPose({ skeleton: prepared.skeleton.id, root: null, joints: [] }).success,
      true,
    );
    const restored = inst.positions();
    for (let i: number = 0; i < restored.length; ++i) {
      assert.ok(Math.abs(restored[i]! - prepared.bodyMesh.positions[i]!) < 1e-12);
    }
  });

  test("bone gaze consumes its channel without also driving the carried gaze shape", (): void => {
    const prepared: IAutoMovieHumanPreparedSkin = prepareHumanSkin(
      syntheticMesh(),
      createHumanSkinTubeFrames(),
      { ...createHumanSkinTubeFace(), contact: false },
    );
    // Supply matching morph names independently of the synthetic landmarks.
    const targets: IAutoMovieMeshMorphTarget[] = [
      "eyeLookDownLeft",
      "mouthSmileRight",
      "viseme_sil",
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
        expressionWeights: { eyeLookDownLeft: 1, mouthSmileRight: 0.5, viseme_sil: 1 },
      }).success,
    );
    assert.notDeepEqual(
      instance.resolvedBones()[eye]!.worldRotation,
      prepared.restBones[eye]!.worldRotation,
    );
    assert.deepEqual(
      Array.from(instance.morphWeights(), (value: number | undefined): number => value ?? 0),
      [0, 0.5, 0],
    );
    instance.dispose();
  });

  test("upper lip and lower lip keep distinct weights and separate when jaw opens", (): void => {
    const prepared: IAutoMovieHumanPreparedSkin = prepareSyntheticSkin();
    const inst = prepared.instantiate();
    const restPos = Float64Array.from(inst.positions());
    const res = inst.applyPose({
      skeleton: prepared.skeleton.id,
      root: null,
      joints: [{ bone: "jaw", flexion: 30, abduction: 0, twist: 0 }],
    });
    assert.equal(res.success, true);
    const openPos = inst.positions();
    // The jaw's weight at each lip, which MPFB2's weights carry onto the face.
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

  test("a viseme's weight moves the joints its viseme binds, in place of their channels", (): void => {
    const prepared: IAutoMovieHumanPreparedSkin = prepareSyntheticSkin();
    const flexion = (weights: Record<string, number>): number => {
      const inst = prepared.instantiate();
      assert.equal(inst.patch({ expressionWeights: weights }).success, true);
      const jaw = inst.resolvedBones().find((b) => b.bone === "jaw")!;
      const rest = prepared.restBones.find((b) => b.bone === "jaw")!;
      // The jaw's turn from rest, split into its clinical angles.
      const q = jaw.worldRotation;
      const r = rest.worldRotation;
      return humanJawAngles([
        r.w * q.x - r.x * q.w - r.y * q.z + r.z * q.y,
        r.w * q.y + r.x * q.z - r.y * q.w - r.z * q.x,
        r.w * q.z - r.x * q.y + r.y * q.x - r.z * q.w,
        r.w * q.w + r.x * q.x + r.y * q.y + r.z * q.z,
      ])[0];
    };
    const visemeJoints = prepared.model.visemeJoints!;
    const aa: number = visemeJoints.find((j) => j.viseme === "aa" && j.joint === "jaw")!.flexion!;
    const open: number = prepared.model.expressionJoints!.find((j) => j.channel === "jawOpen")!.flexion!;
    assert.ok(Math.abs(flexion({ viseme_aa: 1 }) - aa) < 1e-6, "aa sets the jaw alone");
    // A held viseme takes the jaw from its channel; a half-spoken one shares it.
    assert.ok(Math.abs(flexion({ viseme_aa: 1, jawOpen: 1 }) - aa) < 1e-6);
    assert.ok(Math.abs(flexion({ viseme_aa: 0.5, jawOpen: 1 }) - (0.5 * aa + 0.5 * open)) < 1e-6);
    assert.ok(Math.abs(flexion({ jawOpen: 1 }) - open) < 1e-6, "the channel alone outside speech");
  });

  test("two interleaved instances pose independently with atomic rollback, disposal and zero warm regen", (): void => {
    const prepared = prepareHumanSkin(
      syntheticMesh(1.12),
      createHumanSkinTubeFrames(1.12),
      createHumanSkinTubeFace(1.12),
    );
    const a = prepared.instantiate();
    const b = prepared.instantiate();

    const snapA0 = a.snapshot();
    assert.equal(
      a.applyPose({
        skeleton: prepared.skeleton.id,
        root: null,
        joints: [{ bone: "leftUpperArm", flexion: 80, abduction: 30, twist: 0 }],
      }).success,
      true,
    );
    assert.equal(
      b.applyPose({
        skeleton: prepared.skeleton.id,
        root: null,
        joints: [{ bone: "rightUpperLeg", flexion: 90, abduction: 0, twist: 0 }],
      }).success,
      true,
    );

    const posA = Float64Array.from(a.positions());
    const posB = Float64Array.from(b.positions());
    // The left arm moved on A and stayed on B.
    let apart: number = 0;
    for (let v: number = 0; v < posA.length / 3; ++v)
      if (prepared.coordinate(v).owner === "hand.mirror")
        apart = Math.max(apart, Math.hypot(
          posA[3 * v]! - posB[3 * v]!,
          posA[3 * v + 1]! - posB[3 * v + 1]!,
          posA[3 * v + 2]! - posB[3 * v + 2]!,
        ));
    assert.ok(apart > 0.1, "instances A and B must differ");

    // Refused updates preserve prior revision and state atomically.
    const revBefore = a.poseRevision;
    const badRom = a.applyPose({
      skeleton: prepared.skeleton.id,
      root: null,
      joints: [{ bone: "leftLowerLeg", flexion: 300, abduction: 0, twist: 0 }],
    });
    assert.equal(badRom.success, false);
    if (badRom.success) assert.fail("The out-of-range pose advanced the revision");
    assert.equal(badRom.errors[0]?.path, "$input.pose");
    assert.equal(badRom.value.revision, revBefore);
    assert.equal(a.poseRevision, revBefore);

    const badPatch = a.patch({
      expressionWeights: { jaw_open_corrective: 0.5 },
    });
    assert.equal(badPatch.success, false);
    if (badPatch.success) assert.fail("The reserved expression advanced the revision");
    assert.equal(badPatch.errors[0]?.path, "$input.expressionWeights");
    assert.equal(badPatch.value.revision, revBefore);
    assert.equal(a.poseRevision, revBefore);

    // A weight names an ARKit channel or a morph target; a helper is declared.
    const unknownWeight = a.patch({ expressionWeights: { blink: 1 } });
    assert.equal(unknownWeight.success, false);
    assert.equal(a.poseRevision, revBefore);
    const declared = new Set((prepared.skeleton.helpers ?? []).map((h) => h.bone));
    assert.ok(declared.has("tongueTip"));
    // This fixture has no eye pieces from which to derive lid helpers.
    assert.equal(declared.has("leftUpperLid"), false);
    const undeclaredHelper = a.patch({
      helpers: [
        { bone: "leftUpperLid", flexion: 10, abduction: null, twist: null },
      ],
    });
    assert.equal(undeclaredHelper.success, false);
    assert.equal(a.poseRevision, revBefore);

    // Zero warm anatomy generations or bind preparations across all updates.
    assert.equal(a.stats.anatomyGenerations, 0);
    assert.equal(a.stats.bindPreparations, 0);
    assert.equal(b.stats.anatomyGenerations, 0);
    assert.equal(b.stats.bindPreparations, 0);

    // Restore snapshot brings A back to neutral.
    assert.equal(a.restore(snapA0).success, true);
    const restoredA = a.positions();
    for (let i: number = 0; i < restoredA.length; ++i)
      assert.ok(Math.abs(restoredA[i]! - prepared.bodyMesh.positions[i]!) < 1e-12);

    // Disposal blocks subsequent reads and updates on A without affecting B.
    a.dispose();
    assert.equal(a.disposed, true);
    assert.throws(() => a.positions(), /disposed/);
    assert.equal(a.applyPose(snapA0.pose).success, false);
    assert.equal(b.disposed, false);
    assert.equal(b.positions().length, prepared.bodyMesh.positions.length);
    b.dispose();
  });

  test("copies helper scale and refuses a collapsed axis without changing the pose", (): void => {
    const instance: IAutoMovieHumanSkinInstance = prepareSyntheticSkin().instantiate();
    const helper: IAutoMovieHelperPose = {
      bone: "tongueTip",
      flexion: null,
      abduction: null,
      twist: null,
      scale: { x: 1.25, y: 0.75, z: 1 },
    };
    const scale: IAutoMovieVector3 = { ...helper.scale! };
    assert.ok(instance.patch({ helpers: [{ ...helper, scale }] }).success);
    scale.x = 0;
    const before: IAutoMovieHumanSkinInstanceSnapshot = instance.snapshot();
    assert.deepEqual(before.pose.helpers?.[0]?.scale, helper.scale);
    assert.equal(instance.patch({ helpers: [{ ...helper, scale }] }).success, false);
    assert.deepEqual(instance.snapshot(), before);
    assert.ok(instance.patch({ helpers: [{ ...helper, scale: null }] }).success);
    assert.equal(instance.snapshot().pose.helpers?.[0]?.scale, null);
    assert.ok(instance.restore(before).success);
    before.pose.helpers![0]!.scale!.y = 1;
    assert.deepEqual(instance.snapshot().pose.helpers?.[0]?.scale, helper.scale);
    instance.dispose();
  });

  test("skins every located vertex onto its posed and expressed position", (): void => {
    const prepared: IAutoMovieHumanPreparedSkin = prepareHumanSkinTube(true).skin;
    const undriven: IAutoMovieMeshMorphTarget | undefined = (
      prepared.bodyMesh.targets ?? []
    ).find(
      (t: IAutoMovieMeshMorphTarget): boolean =>
        (t.driver ?? null) === null && t.name !== "jawOpen",
    );
    assert.ok(undriven !== undefined, "the tube carries an undriven target");
    const instance: IAutoMovieHumanSkinInstance = prepared.instantiate();
    assert.equal(
      instance.patch({
        joints: [
          { bone: "head", flexion: 20, abduction: 10, twist: -15 },
          { bone: "leftUpperArm", flexion: 70, abduction: 40, twist: 20 },
        ],
        expressionWeights: { jawOpen: 0.6, [undriven.name]: 0.8 },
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
        Math.hypot(
          point.x - posed[3 * v]!,
          point.y - posed[3 * v + 1]!,
          point.z - posed[3 * v + 2]!,
        ),
      );
    }
    assert.ok(worst <= 1e-9, `a vertex skins ${worst} m off its located point`);
    instance.dispose();
  });

  test.each([false, true])("the body rig uses 8-slot linear twist helpers and preserves its joint palette with contact %s", (contact: boolean): void => {
    const frames: Map<string, IAutoMovieHumanSegmentFrame> = createHumanSkinTubeFrames();
    const options: AutoMovieHumanPreparedSkin.IPrepareOptions = {
      ...createHumanSkinTubeFace(),
      contact,
    };
    // Enclose the skeleton with a lateral face just beyond each hand.
    // Project the middle finger onto it so the transfer has a nearby source
    // with an outward normal. The remote corners still require inpainting.
    const finger: IAutoMovieHumanSegmentFrame = frames.get("middle.middle")!;
    const x: number = finger.origin[0] / 1000;
    const y: number = finger.origin[1] / 1000;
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
    const prepared: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(
      mesh,
      frames,
      options,
    );
    const skin: IAutoMovieMeshSkin = prepared.bodyMesh.skin!;
    assert.equal(skin.rollHelpers, undefined);
    assert.equal(skin.method, "linear");
    assert.equal(skin.influences, 8);
    assert.equal(skin.strain, undefined);
    if (!contact) assert.equal(prepared.bodyMesh.contact, undefined);
    assert.equal(prepared.skeleton.drivers, undefined);
    assert.equal(
      prepared.skeleton.helpers!.filter(({ segmentTwist }): boolean => !!segmentTwist).length,
      32,
    );
    const identity: string = AutoMovieHumanPreparedSkin.identity(mesh, frames, options);
    const maximumBytes: number = 64 * 1024 ** 2;
    const bytes: Uint8Array = AutoMovieHumanPreparedSkin.encode(prepared, identity, maximumBytes);
    const restored: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.decode(
      bytes,
      identity,
      maximumBytes,
    );
    assert.deepEqual(restored.skeleton.helpers, prepared.skeleton.helpers);
    assert.equal(restored.bodyMesh.skin?.method, "linear");
    assert.equal(restored.bodyMesh.skin?.influences, 8);
    assert.equal(restored.bodyMesh.skin?.strain, undefined);
    const stages: string[] = prepared.stages.map(
      (entry: IAutoMovieHumanSkinPreparationStage): string => entry.stage,
    );
    assert.equal(stages.includes("contact"), contact);
    assert.equal(stages.includes("bodyStrain"), false);
    assert.equal(stages.at(-1), "model");
    const start: number = stages.indexOf("normals");
    assert.deepEqual(stages.slice(start, start + 4), [
      "normals",
      "bodyTransfer",
      "bodyWeights",
      "bodyCorrectives",
    ]);
    // The archive names the shared network instead of storing it.
    const { correctives }: IAutoMovieMeshSkin = skin;
    assert.ok(correctives !== undefined && correctives.moved.length > 0);
    assert.deepEqual(restored.bodyMesh.skin?.correctives, correctives);
    assert.equal(
      restored.bodyMesh.skin?.correctives?.network,
      correctives.network,
    );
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
        joints: [{ bone: "leftUpperArm", flexion: 70, abduction: 40, twist: 20 }],
      }).success);
    const positions: Float64Array = instance.positions();
    assert.deepEqual(loaded.positions(), positions);
    loaded.dispose();
    assert.ok(positions.every(Number.isFinite));
    // The left arm carries its hand sample at vertex 8.
    assert.ok(Math.hypot(
      positions[24]! - x,
      positions[25]! - y,
      positions[26]! + 0.5,
    ) > 1e-6);
    instance.dispose();
  });

  test("dense tube preparation reproduces its pinned outputs", (): void => {
    // Normals and physical vertices were pinned at a784225a94,
    // before #5085 replaced its object code with typed arrays. The bone
    // indices and weights record #5090's MPFB2 head and jaw binding and
    // #5378's body weights and twist joints from SOMA-X, which also moved
    // every target baked against them. Targets use the lower incisors after bite clearance (#5122), including the
    // resulting jaw, speech and single-joint head contact deltas. Speech
    // also limits compression against the dental arch on this unlined tube.
    // Version 60 limits elbow contact before a posed triangle turns over.
    // Contact uses the same trilinear field at rest and in each pose.
    // Testing separation on the carrier axes (#5094) changed 14 head
    // targets and removed two. Sharing the affine skin evaluation then
    // changed 16 quantized leg contacts by at most 0.061 micrometres.
    // Neither change moved a target outside contact. Carrying the face units
    // by degree-one moving least squares (#5089) changed only the targets.
    // The compact archive hashes decoded integer-folded octahedral I16 normals
    // and normalized U16 weights after preparation. Targets bake against those
    // U16 weights and binary32 rest positions; position deltas use binary32.
    // Integer values hash exactly. Round normals and deltas to 1e-9 and weights
    // to 1e-7 before hashing.
    const rest: number[] = Array.from(createHumanSkinTubeMesh().positions);
    const face: ReturnType<typeof createHumanSkinTubeFace> =
      createHumanSkinTubeFace();
    const { skin: prepared, progress }: IHumanSkinTube = prepareHumanSkinTube(true);
    // The incisor pair is symmetric. Its midpoint lies on the midline
    // at either central incisor's sagittal edge, in millimetres.
    const incisor: IAutoMovieHumanToothPlacement = face.mouth.teeth.find(
      (tooth: IAutoMovieHumanToothPlacement): boolean =>
        tooth.name === "lower.right.centralIncisor",
    )!;
    const pivot: IAutoMovieVector3 = prepared.restBones.find(
      (bone: IAutoMovieResolvedBone): boolean => bone.bone === "jaw",
    )!.worldPosition;
    const reach: number = Math.hypot(
      incisor.neck[0] + incisor.axis[0] * incisor.crown.height - pivot.x * 1000,
      incisor.neck[1] + incisor.axis[1] * incisor.crown.height - pivot.y * 1000,
    );
    assert.ok(Math.abs(prepared.jaw.reach - reach) < 1e-9);
    assert.deepEqual(progress.slice(0, 2), ["regions", "fields"]);
    assert.equal(progress.at(-1), "pairs");
    assert.ok(progress.includes("bake.rightLowerArm"));
    assert.equal(
      prepared.stages.filter(
        (entry: IAutoMovieHumanSkinPreparationStage): boolean =>
          entry.stage === "contact",
      ).length,
      1,
    );
    const mesh: IAutoMovieMesh = prepared.bodyMesh;
    assert.equal(mesh.positions.length, rest.length);
    // Preparation quantizes base attributes to single precision for the
    // compact archive: a metre-scale coordinate moves by at most half a
    // binary32 ulp, about 1.2e-7 m, far below any micrometre clearance.
    for (let i: number = 0; i < rest.length; ++i)
      assert.ok(
        Math.abs(mesh.positions[i]! - rest[i]!) < 2e-7,
        `Rest coordinate ${i} changed by at least 2e-7 m`,
      );
    const rounded = (values: ArrayLike<number>, step: number): number[] => {
      const out: number[] = new Array<number>(values.length);
      for (let i: number = 0; i < values.length; ++i)
        out[i] = Math.round(values[i]! / step);
      return out;
    };
    const digest = (values: ArrayLike<number>): string =>
      createHash("sha256")
        .update(Buffer.from(Float64Array.from(values).buffer))
        .digest("hex");
    // Targets keep the vertices whose delta exceeds 1e-5 m (#5086), in either
    // the sparse or the dense form.
    const targets: number[] = [];
    for (const target of mesh.targets ?? []) {
      const delta: number[] = [];
      for (let v: number = 0; v < mesh.positions.length / 3; ++v) {
        const [x, y, z] = targetDelta(target, v);
        if (Math.hypot(x, y, z) > 1e-5) delta.push(v, x, y, z);
      }
      targets.push(...rounded(delta, 1e-9));
    }
    const physical: number[] = (mesh.physicalVertices?.vertices ?? []).map(
      (v: number | null): number => (v === null ? -1 : v),
    );
    assert.deepEqual(
      {
        vertices: mesh.positions.length / 3,
        normals: digest(rounded(mesh.normals!, 1e-9)),
        boneIndices: digest(mesh.skin!.boneIndices),
        weights: digest(rounded(mesh.skin!.weights, 1e-7)),
        physical: digest(physical),
        targets: digest(targets),
      },
      {
        vertices: 11128,
        normals:
          "4c6ebdae0bc7764fdab1b0d46fec36b2001f988b3ded7708f267362ac8aa1b92",
        boneIndices:
          "6967114f1f94fde66859093490224e1333fe07aac7faadfd747a9bb3cdfe83ac",
        weights:
          "5617e06a66c6b989a9b355abc6a843b7760b4d791f0fa828cdf17977bf783136",
        physical:
          "678b0d265c8a7bfdb5c30fee45e046289917306f3966c12998dd77fa12cb4632",
        targets:
          "5c2a42d2bd1540ee6beb2839d213a865f593ee7e1da21f44661f4ecf2114942f",
      },
    );
  });
});

test("preparation and archive preserve unilateral rest landmarks and invalidate edited frames", (): void => {
  const frames = createHumanSkinTubeFrames();
  const mesh = createHumanSkinTubeMesh();
  const leftFrames = new Map<string, IAutoMovieHumanSegmentFrame>();
  for (const [key, frame] of frames) leftFrames.set(key, humanSegmentFrameMirror(frame));
  const options = { ...createHumanSkinTubeFace(), contact: false, leftFrames };
  const symmetric = AutoMovieHumanPreparedSkin.identity(mesh, frames, options);
  leftFrames.set("forearm", { ...leftFrames.get("forearm")!, origin: [30, 1170, -300] });
  leftFrames.set("eye", { ...leftFrames.get("eye")!, origin: [79, 1579, -31] });
  const identity = AutoMovieHumanPreparedSkin.identity(mesh, frames, options);
  assert.notEqual(identity, symmetric);
  assert.equal(identity, AutoMovieHumanPreparedSkin.identity(mesh, frames, {
    ...options, leftFrames: new Map([...leftFrames].reverse()),
  }));
  const prepared = AutoMovieHumanPreparedSkin.prepare(mesh, frames, options);
  const maximum = 64 * 1024 ** 2;
  const bytes = AutoMovieHumanPreparedSkin.encode(prepared, identity, maximum);
  const loaded = AutoMovieHumanPreparedSkin.decode(bytes, identity, maximum);
  assert.throws(() => AutoMovieHumanPreparedSkin.decode(bytes, symmetric, maximum));
  for (const skin of [prepared, loaded]) {
    for (const [bone, frame] of [
      ["leftLowerArm", leftFrames.get("forearm")!],
      ["rightLowerArm", frames.get("forearm")!],
      ["leftEye", leftFrames.get("eye")!],
      ["rightEye", frames.get("eye")!],
    ] as const) {
      const p = skin.restBones.find((entry) => entry.bone === bone)!.worldPosition;
      const [x, y, z] = frame.origin;
      assert.ok(Math.hypot(p.x * 1000 - x, p.y * 1000 - y, p.z * 1000 - z) < 1e-9, bone);
    }
  }
});
