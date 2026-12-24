import {
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryRigOperations as Rig,
} from "@automovie/geometry";
import type {
  AutoMovieSkinJoint,
  IAutoMovieBone,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieExpressionJoint,
  IAutoMovieHelperBone,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieJointMotion,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshPhysicalVertices,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
  IAutoMovieVisemeJoint,
} from "@automovie/interface";

import { HUMAN_LID_LAW } from "../eye-rig/HUMAN_LID_LAW";
import type { IHumanLidRig } from "../eye-rig/IHumanLidRig";
import { deriveHumanLidMargins } from "../eye-rig/deriveHumanLidMargins";
import { deriveHumanLidRig } from "../eye-rig/deriveHumanLidRig";
import { prepareHumanLidTargets } from "../eye-rig/prepareHumanLidTargets";
import { weighHumanLids } from "../eye-rig/weighHumanLids";
import type { IHumanFaceUnitsFollowers } from "../face-units/IHumanFaceUnitsFollowers";
import type { IHumanFaceUnitsRegion } from "../face-units/IHumanFaceUnitsRegion";
import type { IHumanRigidMotion } from "../face-units/IHumanRigidMotion";
import { carryHumanFaceUnitLids } from "../face-units/carryHumanFaceUnitLids";
import { fitHumanFaceUnitJaw } from "../face-units/fitHumanFaceUnitJaw";
import { followHumanMouthRims } from "../face-units/followHumanMouthRims";
import { prepareHumanFaceUnitRegion } from "../face-units/prepareHumanFaceUnitRegion";
import { prepareHumanFaceUnitTargets } from "../face-units/prepareHumanFaceUnitTargets";
import { splitHumanFaceUnitJaw } from "../face-units/splitHumanFaceUnitJaw";
import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../head/mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import type { IHumanFaceSkin } from "./IHumanFaceSkin";
import type { IHumanFaceSkinInput } from "./IHumanFaceSkinInput";
import type { IHumanHarmonicProfile } from "./IHumanHarmonicProfile";
import type { IHumanJawRig } from "./IHumanJawRig";
import type { IHumanJawTargets } from "./IHumanJawTargets";
import type { IHumanLipSeal } from "./IHumanLipSeal";
import type { IHumanMouthLiningField } from "./IHumanMouthLiningField";
import type { IHumanSkinStageObserver } from "./IHumanSkinStageObserver";
import type { IHumanTongueRig } from "./IHumanTongueRig";
import { quantizeSkinWeightRowU16 } from "./archive/quantizeSkinWeightRowU16";
import { createHumanHarmonicProfile } from "./createHumanHarmonicProfile";
import { deriveHumanTongueRig } from "./deriveHumanTongueRig";
import { deriveHumanTongueSlides } from "./deriveHumanTongueSlides";
import { deriveHumanVisemeJaws } from "./deriveHumanVisemeJaws";
import { fillHumanMouthLining } from "./fillHumanMouthLining";
import { humanVisemeJoints } from "./humanVisemeJoints";
import { prepareHumanExpression } from "./prepareHumanExpression";
import { prepareHumanJawPose } from "./prepareHumanJawPose";
import { prepareHumanJawRedistribution } from "./prepareHumanJawRedistribution";
import { prepareHumanJawTargets } from "./prepareHumanJawTargets";
import { prepareHumanLipContact } from "./prepareHumanLipContact";
import { prepareHumanLipSeal } from "./prepareHumanLipSeal";
import { prepareHumanMixTargets } from "./prepareHumanMixTargets";
import { prepareHumanMouthTargets } from "./prepareHumanMouthTargets";
import { prepareHumanPhysicalVertices } from "./prepareHumanPhysicalVertices";
import { prepareHumanSkinTargetShape } from "./prepareHumanSkinTargetShape";
import { readHumanMouthRimSides } from "./readHumanMouthRimSides";
import { solveHumanVisemeTongues } from "./solveHumanVisemeTongues";
import { supportsHumanJawChannel } from "./supportsHumanJawChannel";

/**
 * Bind the face: the lids, the jaw and the mouth's lining, and the targets and
 * joints of its expressions and visemes.
 *
 * The answer follows from the input alone, so a preparation may keep it
 * (`IHumanStageKeeper`). The observer sees the work and decides nothing.
 */
export function prepareHumanFaceSkin(
  input: IHumanFaceSkinInput,
  { lap, onSubStage: emitSubStage }: IHumanSkinStageObserver,
): IHumanFaceSkin {
  const {
    mesh, normals, micro, nano, rig, helpers, restBones, correctives, eyeMeshes,
    jaw, jawFrame, mouth, faceLandmarks, method,
  } = input;
  const { positions, indices } = mesh;
  const vertexCount: number = positions.length / 3;
  const palette: AutoMovieSkinJoint[] = [...input.palette];
  const paletteIndex: Map<AutoMovieSkinJoint, number> = new Map(
    palette.map(
      (joint: AutoMovieSkinJoint, slot: number): [AutoMovieSkinJoint, number] => [
        joint,
        slot,
      ],
    ),
  );
  const boneIndices: number[] = input.boneIndices.slice();
  const weights: number[] = input.weights.slice();
  const stride = 8 as const;
  const tongue: IHumanTongueRig = deriveHumanTongueRig(
    mouth.tongue,
    jaw.headTurn,
    jawFrame,
    undefined,
    mouth,
  );
  const resolveRest: ReturnType<typeof AutoMovieGeometryKinematicsOperations.prepareResolvePose> =
    AutoMovieGeometryKinematicsOperations.prepareResolvePose(
      rig.skeleton,
      rig.jointAxes,
      rig.restFrames,
    );

  // HM08's face bound to the skin, and its head and jaw weights carried onto
  // the face, as MPFB2 carries a proxy's weights from its base mesh.
  const tRim: number = emitSubStage === undefined ? 0 : performance.now();
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const crease: Map<number, number> = new Map();
  const rimSides: Int8Array = readHumanMouthRimSides(
    mesh.indices,
    mesh.coordinates,
    mesh.owners,
    crease,
    mesh.positions,
    notes,
  );
  const lipContact: (z: number) => number = prepareHumanLipContact(
    mesh.positions,
    rimSides,
    mouth,
  );
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "faceBinding",
      subStage: "rimAndContact",
      milliseconds: performance.now() - tRim,
      counts: {
        creaseVertices: crease.size,
      },
    });
  }
  const region: IHumanFaceUnitsRegion = prepareHumanFaceUnitRegion({
    positions: mesh.positions,
    normals,
    indices: mesh.indices,
    coordinates: mesh.coordinates,
    owners: mesh.owners,
    palette,
    boneIndices,
    weights,
    rimSides,
    coincident: nano,
    lipContact,
    landmarks: faceLandmarks,
    onSubStage: emitSubStage,
  });
  const tSplitJaw: number = emitSubStage === undefined ? 0 : performance.now();
  splitHumanFaceUnitJaw(region, palette, nano, boneIndices, weights);
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "faceBinding",
      subStage: "splitJaw",
      milliseconds: performance.now() - tSplitJaw,
      counts: {
        boundVertices: region.binding.vertices.length,
      },
    });
  }

  // Each eye's lids turn about its globe and take MPFB2's orbicularis shares
  // of the head weight.
  const tLidRig: number = emitSubStage === undefined ? 0 : performance.now();
  const lids: IHumanLidRig | null =
    eyeMeshes.length === 0
      ? null
      : deriveHumanLidRig({
          positions: mesh.positions,
          ...deriveHumanLidMargins(mesh, notes),
          ...carryHumanFaceUnitLids(region, vertexCount, micro),
          eyes: (["leftEye", "rightEye"] as const).flatMap(
            (
              bone: "leftEye" | "rightEye",
            ): Parameters<typeof deriveHumanLidRig>[0]["eyes"] => {
              const globe: IAutoMovieHumanPreparedSkinEye | undefined =
                eyeMeshes.find(
                  (piece: IAutoMovieHumanPreparedSkinEye): boolean =>
                    piece.bone === bone,
                );
              if (globe === undefined) return [];
              return [{
                bone,
                rest: rig.skeleton.bones.find(
                  (b: IAutoMovieBone): boolean => b.bone === bone,
                )!.rest,
                centre: rig.jointPositions.get(bone)!,
                globe: globe.mesh.positions,
              }];
            },
          ),
        }, notes);
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "faceBinding",
      subStage: "lidRig",
      milliseconds: performance.now() - tLidRig,
      counts: {
        lidSides: lids?.sides.length ?? 0,
        lidHelpers: lids?.helpers.length ?? 0,
      },
    });
  }
  const corners: Map<string, symbol> | undefined =
    emitSubStage === undefined ? undefined : new Map();
  const lidHarmonicProfile: IHumanHarmonicProfile | undefined =
    corners === undefined ? undefined : createHumanHarmonicProfile(corners);
  if (lids !== null) {
    const tLidWeigh: number =
      emitSubStage === undefined ? 0 : performance.now();
    for (const helper of lids.helpers) {
      paletteIndex.set(helper.bone, palette.length);
      palette.push(helper.bone);
    }
    weighHumanLids(
      lids,
      palette,
      boneIndices,
      weights,
      mesh,
      nano,
      lidHarmonicProfile,
    );
    if (emitSubStage !== undefined) {
      let lidVertices: number = 0;
      for (const side of lids.sides) lidVertices += side.vertices.length;
      emitSubStage({
        stage: "faceBinding",
        subStage: "lidWeighAndHarmonic",
        milliseconds: performance.now() - tLidWeigh,
        counts: {
          lidVertices,
          harmonicPatches: lidHarmonicProfile!.patches,
          ...lidHarmonicProfile!.counts,
          harmonicUnknowns: lidHarmonicProfile!.unknowns,
          harmonicEdges: lidHarmonicProfile!.edges,
          harmonicSolves: lidHarmonicProfile!.solves,
          harmonicCgIterations: lidHarmonicProfile!.iterations,
        },
      });
    }
  }
  const skeletonHelpers: IAutoMovieHelperBone[] = [
    ...helpers,
    ...(lids?.helpers ?? []),
  ];
  lap("faceBinding");

  // Jaw weights and posed displacements share one harmonic solve operator
  // between the moving lip rims and the mucosa bound to each jaw.
  const mouthHarmonicProfile: IHumanHarmonicProfile | undefined =
    corners === undefined ? undefined : createHumanHarmonicProfile(corners);
  const tLining: number = emitSubStage === undefined ? 0 : performance.now();
  const liningField: IHumanMouthLiningField | null = fillHumanMouthLining({
    crease,
    positions: mesh.positions,
    indices: mesh.indices,
    coordinates: mesh.coordinates,
    owners: mesh.owners,
    coincident: nano,
    mouth,
    boneIndices,
    weights,
    harmonicProfile: mouthHarmonicProfile,
  });
  corners?.clear();
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "lining",
      subStage: "mouthLiningHarmonic",
      milliseconds: performance.now() - tLining,
      counts: {
        liningVertices: liningField?.vertices.length ?? 0,
        harmonicPatches: mouthHarmonicProfile!.patches,
        ...mouthHarmonicProfile!.counts,
        harmonicUnknowns: mouthHarmonicProfile!.unknowns,
        harmonicEdges: mouthHarmonicProfile!.edges,
        harmonicSolves: mouthHarmonicProfile!.solves,
        harmonicCgIterations: mouthHarmonicProfile!.iterations,
      },
    });
  }
  lap("lining");

  // Quantize skin weights to their final U16 fixed points before baking
  // lid/jaw/viseme targets and self-contact so every inverse-skinned target
  // matches runtime skinning bit for bit.
  const quantFloored: Int32Array = new Int32Array(stride);
  const quantRemainder: Float64Array = new Float64Array(stride);
  const quantUsed: Uint8Array = new Uint8Array(stride);
  for (let v: number = 0; v < vertexCount; ++v)
    quantizeSkinWeightRowU16(
      weights,
      weights,
      stride * v,
      stride,
      quantFloored,
      quantRemainder,
      quantUsed,
    );

  const motions: Map<string, IHumanRigidMotion> = new Map();
  for (const channel of jaw.channels) {
    const motion: IHumanRigidMotion | null = fitHumanFaceUnitJaw(
      region,
      channel.channel,
    );
    if (motion !== null) motions.set(channel.channel, motion);
  }
  // The visemes' jaws: each visemes02 target's lower teeth, whose turn the
  // jaw joint takes and whose target keeps what the turn leaves; the tongue
  // closes each consonant's contact under its viseme's jaw.
  for (const unit of region.units.targets)
    if (unit.pack === "visemes02" && unit.name !== "viseme_sil") {
      const motion: IHumanRigidMotion | null = fitHumanFaceUnitJaw(
        region,
        unit.name,
      );
      if (motion !== null) motions.set(unit.name, motion);
    }
  const visemeJaws: IHumanJawRig.IMotion[] = deriveHumanVisemeJaws(
    jaw,
    (name: string): IHumanRigidMotion | null => motions.get(name) ?? null,
  );
  // The base of the tongue slides with every one of these jaw motions.
  const slides: ReturnType<typeof deriveHumanTongueSlides> =
    deriveHumanTongueSlides(
      [...jaw.channels, ...visemeJaws],
      jawFrame.rotation,
    );

  const skeleton: IAutoMovieSkeleton = {
    ...rig.skeleton,
    helpers: skeletonHelpers.map(
      (helper: IAutoMovieHelperBone): IAutoMovieHelperBone =>
        helper.bone === "tongueBase"
          ? { ...helper, slide: slides.range }
          : helper,
    ),
    floors: [tongue.floor],
  };

  const physicalVertices: IAutoMovieMeshPhysicalVertices | undefined =
    prepareHumanPhysicalVertices(nano);
  lap("physical");

  // MakeHuman's face targets, carried from HM08 onto the face; the jaw
  // channels' turn the jaw joint, and their targets keep what the turn leaves.
  const tCarry: number = emitSubStage === undefined ? 0 : performance.now();
  const followers: IHumanFaceUnitsFollowers | null = liningField
    ? null
    : followHumanMouthRims({
        positions,
        indices,
        coincident: nano,
        lining: region.lining,
        rims: region.rims,
        mouth,
      });
  const registeredJaw: IAutoMovieHumanPreparedSkin["jaw"] | undefined = jaw.registration?.metric;
  const carried: IAutoMovieMeshMorphTarget[] = prepareHumanFaceUnitTargets({
    region,
    keep: registeredJaw === undefined
      ? undefined
      : (name: string): boolean => supportsHumanJawChannel(registeredJaw, name),
    followers,
    coincident: nano,
    coordinates: mesh.coordinates,
    owners: mesh.owners,
    influence: lids?.influence,
  });
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "faceUnits",
      subStage: "carry",
      milliseconds: performance.now() - tCarry,
      counts: {
        carriedTargets: carried.length,
        boundVertices: region.binding.vertices.length,
      },
    });
  }
  const tShapeFan: number = emitSubStage === undefined ? 0 : performance.now();
  const jawPalette: number = paletteIndex.get("jaw")!;
  const jawWeights: Float64Array = new Float64Array(vertexCount);
  for (let v: number = 0; v < vertexCount; ++v) {
    const off: number = stride * v;
    for (let k: number = 0; k < stride; ++k)
      if (boneIndices[off + k] === jawPalette)
        jawWeights[v] = jawWeights[v]! + weights[off + k]!;
  }
  // Scope the target normal fan to the head/face/oral superset reachable by
  // lid, jaw and facial targets instead of allocating whole-body buffers.
  const targetReach: number[] = [];
  for (let i: number = 0; i < region.binding.vertices.length; ++i)
    targetReach.push(region.binding.vertices[i]!);
  for (let i: number = 0; i < region.lining.length; ++i)
    targetReach.push(region.lining[i]!);
  if (followers !== null)
    for (let i: number = 0; i < followers.vertices.length; ++i)
      targetReach.push(followers.vertices[i]!);
  if (liningField !== null) {
    for (let i: number = 0; i < liningField.vertices.length; ++i)
      targetReach.push(liningField.vertices[i]!);
    for (const [v, host] of liningField.crease) {
      targetReach.push(v);
      targetReach.push(host);
    }
  }
  if (lids !== null) {
    for (const side of lids.sides) {
      for (let i: number = 0; i < side.vertices.length; ++i)
        targetReach.push(side.vertices[i]!);
      if (side.surface !== undefined)
        for (const v of side.surface.vertices) targetReach.push(v);
    }
  }
  const oralReach: number = (4.5 * HUMAN_MOUTH_PRIOR_MUCOSA) / 1000;
  const oralLow: number = mouth.menton[1] / 1000 - oralReach;
  const oralHigh: number = mouth.subnasale / 1000 + oralReach;
  const oralHalfWidth: number = (2 * mouth.width) / 1000 + oralReach;
  const oralMinX: number =
    Math.min(mouth.jaw[0], mouth.front - 2 * mouth.width) / 1000 - oralReach;
  for (let v: number = 0; v < vertexCount; ++v) {
    if (jawWeights[v]! > 0 || rimSides[v] !== 0) {
      targetReach.push(v);
      continue;
    }
    const px: number = positions[3 * v]!;
    const py: number = positions[3 * v + 1]!;
    const pz: number = positions[3 * v + 2]!;
    if (
      px >= oralMinX &&
      py >= oralLow &&
      py <= oralHigh &&
      Math.abs(pz) <= oralHalfWidth
    )
      targetReach.push(v);
  }
  const shape: ReturnType<typeof prepareHumanSkinTargetShape> =
    prepareHumanSkinTargetShape({ positions, normals, indices }, targetReach);
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "faceUnits",
      subStage: "targetShapeFan",
      milliseconds: performance.now() - tShapeFan,
      counts: {
        reachInput: targetReach.length,
      },
    });
  }
  const tVisemeTongue: number =
    emitSubStage === undefined ? 0 : performance.now();
  const tongueSolveCounts:
    | { signBoxes: number; lmIterations: number; reachCalls: number }
    | undefined =
    emitSubStage === undefined
      ? undefined
      : { signBoxes: 0, lmIterations: 0, reachCalls: 0 };
  const visemeTongues: ReturnType<typeof solveHumanVisemeTongues> =
    solveHumanVisemeTongues({
      rig: tongue,
      tongue: mouth.tongue,
      mouth,
      jaw: jawFrame,
      jaws: visemeJaws,
      counts: tongueSolveCounts,
    });
  const visemeJoints: IAutoMovieVisemeJoint[] = humanVisemeJoints(
    visemeJaws,
    visemeTongues,
    tongue.motions,
    slides.motions,
  );
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "faceUnits",
      subStage: "visemeJawsAndTongues",
      milliseconds: performance.now() - tVisemeTongue,
      counts: {
        jawMotions: motions.size,
        visemeJaws: visemeJaws.length,
        tongueContacts: visemeTongues.length,
        tongueSignBoxes: tongueSolveCounts!.signBoxes,
        tongueLmIterations: tongueSolveCounts!.lmIterations,
        tongueReachCalls: tongueSolveCounts!.reachCalls,
      },
    });
  }
  // The lids' and the gaze's motion is the lid helpers' and their
  // correctives; the lid channels' targets keep the face beyond the lids.
  const follow: ReturnType<typeof Rig.prepareResolveHelperFollow> =
    Rig.prepareResolveHelperFollow(skeleton, rig.jointAxes, rig.restFrames);
  const lidTargets: IAutoMovieMeshMorphTarget[] =
    lids === null
      ? []
      : prepareHumanLidTargets({
          rig: lids,
          positions,
          palette,
          boneIndices,
          weights,
          method,
          head: restBones.find((b: IAutoMovieResolvedBone): boolean => b.bone === "head")!,
          eyes: restBones,
          resolve: resolveRest,
          follow,
          skeleton,
          carried,
          shape,
          onSubStage: emitSubStage,
          harmonicProfile: lidHarmonicProfile,
        });
  const redistributeJawBase: (vertex: number, share: number) => number =
    prepareHumanJawRedistribution(
      paletteIndex.get("head")!,
      jawPalette,
      boneIndices,
      weights,
      stride,
    );
  const redistributeJaw: (vertex: number, share: number) => number = (
    vertex: number,
    share: number,
  ): number => {
    redistributeJawBase(vertex, share);
    const base: number = stride * vertex;
    quantizeSkinWeightRowU16(
      weights,
      weights,
      base,
      stride,
      quantFloored,
      quantRemainder,
      quantUsed,
    );
    let jawWeight: number = 0;
    for (let k: number = 0; k < stride; ++k)
      if (boneIndices[base + k] === jawPalette) jawWeight += weights[base + k]!;
    return jawWeight;
  };
  const boundMesh: IAutoMovieMesh = {
    positions,
    normals,
    uvs: null,
    indices,
    ...(physicalVertices === undefined ? {} : { physicalVertices }),
    skin: {
      joints: palette,
      boneIndices,
      weights,
      method,
      influences: stride,
      ...(correctives === undefined ? {} : { correctives }),
    },
  };

  const { face, articulation }: IHumanJawTargets =
    prepareHumanJawTargets({
      face: carried.filter(
        (t: IAutoMovieMeshMorphTarget): boolean =>
          !motions.has(t.name) && !lids?.sides.some(
            (side: IHumanLidRig.ISide): boolean =>
              LID_TARGETS.some((name: string): boolean =>
                t.name === `${name}${side.eye === "leftEye" ? "Left" : "Right"}`),
          ),
      ),
      jaw: { ...jaw, channels: [...jaw.channels, ...visemeJaws] },
      method,
      positions,
      restPositions: Float32Array.from(positions),
      indices,
      jawWeights,
      redistributeJaw,
      carried,
      motions,
      liningField,
      lining: region.lining,
      rimSides,
      lipSides: region.lipSides,
      lipContact,
      mouth,
      followers,
      shape,
      onSubStage: emitSubStage,
      harmonicProfile: mouthHarmonicProfile,
    });
  // The lips meet at their edges in the final skin, whatever draws them.
  const tMouth: number = emitSubStage === undefined ? 0 : performance.now();
  const inside: Uint8Array = new Uint8Array(vertexCount);
  for (const v of region.lining) inside[v] = 2;
  for (const v of liningField?.vertices ??
    followers?.vertices ??
    [])
    inside[v] =
    1;
  for (const v of liningField?.crease.keys() ?? []) inside[v] = 1;
  const seal: IHumanLipSeal | null = prepareHumanLipSeal({
    positions,
    indices,
    coincident: nano,
    rimSides,
    lining: inside,
    // The upper lip gives way up to the nose's base and the lower one down to the chin's edge.
    upper: { red: mouth.upper / 1000, reach: (mouth.subnasale - mouth.stomion) / 1000 },
    lower: { red: mouth.lower / 1000, reach: (mouth.stomion - mouth.menton[1]) / 1000 },
  });
  const opening: IAutoMovieMeshMorphTarget | undefined = articulation.find(
    (t: IAutoMovieMeshMorphTarget): boolean => t.name === "jaw_open_corrective",
  );
  const full: number | undefined = jaw.channels.find(
    (channel: IHumanJawRig.IChannel): boolean => channel.channel === "jawOpen",
  )?.flexion;
  const expressions: IAutoMovieMeshMorphTarget[] = seal === null
    ? face
    : prepareHumanMouthTargets({
        seal,
        positions,
        face,
        shape,
        ...(opening === undefined || full === undefined ? {} : {
          jaw: {
            corrective: opening,
            full,
            limit: jaw.flexionLimit,
            speech: visemeJaws.flatMap((
              spoken: IHumanJawRig.IMotion,
            ): [IAutoMovieMeshMorphTarget, number][] => {
              const target: IAutoMovieMeshMorphTarget | undefined = articulation.find(
                (t: IAutoMovieMeshMorphTarget): boolean => t.name === spoken.channel,
              );
              return target === undefined ? [] : [[target, spoken.flexion]];
            }),
            pose: prepareHumanJawPose({
              mesh: boundMesh,
              skeleton,
              restBones,
              resolve: resolveRest,
              follow,
              vertices: [...targetReach, ...seal.vertices],
            }),
          },
        }),
      });
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "faceUnits",
      subStage: "mouthTargets",
      milliseconds: performance.now() - tMouth,
      counts: {
        lipVertices: seal?.vertices.length ?? 0,
        directTargets: face.length,
        mouthTargets: expressions.length,
      },
    });
  }
  const targets: IAutoMovieMeshMorphTarget[] = [
    ...expressions,
    ...lidTargets,
    ...articulation,
  ];
  const expressionJoints: IAutoMovieExpressionJoint[] = jaw.channels.map(
    (channel: IHumanJawRig.IChannel): IAutoMovieExpressionJoint => ({
      channel: channel.channel,
      joint: "jaw",
      flexion: channel.flexion,
      abduction: channel.abduction,
      twist: channel.twist,
    }),
  );
  for (const { channel } of jaw.channels) {
    const slide: IAutoMovieJointMotion | undefined = slides.motions.get(
      channel,
    );
    if (slide !== undefined) expressionJoints.push({ channel, ...slide });
  }
  expressionJoints.push(
    ...tongue.expressionJoints,
    ...(lids?.expressionJoints ?? []),
  );
  // A pair of expressions can fold skin that neither folds alone.
  const tMix: number = emitSubStage === undefined ? 0 : performance.now();
  const hidden: boolean[] = mesh.owners.map((name: string): boolean =>
    name.startsWith("eye.pocket"),
  );
  const mixed: IAutoMovieMeshMorphTarget[] = targets.length === 0
    ? []
    : prepareHumanMixTargets({
        mesh: { ...boundMesh, targets },
        skeleton,
        restBones,
        resolve: resolveRest,
        follow,
        express: prepareHumanExpression(skeleton, {
          expressionJoints,
          visemeJoints,
        }),
        channels: jaw.channels.map(
          ({ channel }: IHumanJawRig.IChannel): string => channel,
        ),
        coincident: nano,
        vertices: [...targetReach, ...(seal?.vertices ?? [])],
        seen: Uint8Array.from(
          { length: vertexCount },
          (_: unknown, v: number): number =>
            hidden[mesh.coordinates[3 * v]!] ? 0 : 1,
        ),
        held: Uint8Array.from(rimSides, (side: number): number =>
          side === 0 ? 0 : 1,
        ),
        shape,
      });
  targets.push(...mixed);
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "faceUnits",
      subStage: "mixTargets",
      milliseconds: performance.now() - tMix,
      counts: { correctives: mixed.length },
    });
  }
  for (const { eye, surface } of lids?.sides ?? []) {
    if (!surface?.pierced.size) continue;
    notes.push({
      node: eye,
      contract: "the edges of the lids stay outside the globe",
      detail: `${surface.pierced.size} vertices along the edges of the lids of the ${eye === "leftEye" ? "left" : "right"} eye enter the globe while the eye turns or closes. The lids are drawn there all the same.`,
    });
  }
  return {
    palette,
    boneIndices,
    weights,
    skeleton,
    physicalVertices,
    targets,
    expressionJoints,
    visemeJoints,
    visemeJaws,
    notes,
  };
}

/**
 * The carried lid and gaze targets the lid helpers and their correctives
 * replace.
 */
const LID_TARGETS: readonly string[] = [
  ...Object.keys(HUMAN_LID_LAW.channels),
  "eyeLookUp", "eyeLookDown", "eyeLookIn", "eyeLookOut",
];
