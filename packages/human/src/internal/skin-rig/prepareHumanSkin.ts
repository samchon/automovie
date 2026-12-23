import {
  AutoMovieGeometryImplicitSkinning,
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryRigOperations as Rig,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSkinPreparationStageName,
  AutoMovieQuaternionTuple,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieBone,
  IAutoMovieColor,
  IAutoMovieConstructionRealization,
  IAutoMovieExpressionJoint,
  IAutoMovieHelperBone,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieHumanPreparedSkinMouthPart,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSkinPreparationStage,
  IAutoMovieHumanSkinWeightBinding,
  IAutoMovieJointMotion,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshPhysicalVertices,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
  IAutoMovieVisemeJoint,
} from "@automovie/interface";

import { bindHumanBodyCorrectives } from "../body-correctives/bindHumanBodyCorrectives";
import { deriveHumanSkinFolds } from "../body-correctives/deriveHumanSkinFolds";
import { reflectHumanBodyCorrectives } from "../body-correctives/reflectHumanBodyCorrectives";
import { deriveHumanBodyRig } from "../body-rig/deriveHumanBodyRig";
import { reflectsHumanRest } from "../body-rig/reflectsHumanRest";
import type { IHumanBodyTemplateRegistration } from "../body-weights/IHumanBodyTemplateRegistration";
import type { IHumanBodyWeightBinding } from "../body-weights/IHumanBodyWeightBinding";
import { createHumanBodyWeightDenseRows } from "../body-weights/createHumanBodyWeightDenseRows";
import { mirrorHumanSkinWeights } from "../body-weights/mirrorHumanSkinWeights";
import { packHumanBodySkinWeights } from "../body-weights/packHumanBodySkinWeights";
import { pairHumanSkinSides } from "../body-weights/pairHumanSkinSides";
import { transferHumanBodyWeights } from "../body-weights/transferHumanBodyWeights";
import { HUMAN_EYE_TURN } from "../eye-rig/HUMAN_EYE_TURN";
import type { IHumanLidRig } from "../eye-rig/IHumanLidRig";
import { deriveHumanLidMargins } from "../eye-rig/deriveHumanLidMargins";
import { deriveHumanLidRig } from "../eye-rig/deriveHumanLidRig";
import { paintHumanEyeGlobe } from "../eye-rig/paintHumanEyeGlobe";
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
import { prepareHumanCalfTargets } from "../muscle-bellies/prepareHumanCalfTargets";
import type { IHumanImplicitContact } from "../self-contact/IHumanImplicitContact";
import { prepareHumanImplicitContact } from "../self-contact/prepareHumanImplicitContact";
import { HUMAN_MOUTH_MATERIALS } from "../skin-appearance/HUMAN_MOUTH_MATERIALS";
import type { IRegisteredHumanConstruction } from "./IRegisteredHumanConstruction";
import { alignHumanSkinJoints } from "./alignHumanSkinJoints";
import { HUMAN_MOUTH_LINING_OWNERS } from "./HUMAN_MOUTH_LINING_OWNERS";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import type { IHumanHarmonicProfile } from "./IHumanHarmonicProfile";
import type { IHumanJawRig } from "./IHumanJawRig";
import type { IHumanJawTargets } from "./IHumanJawTargets";
import type { IHumanLipSeal } from "./IHumanLipSeal";
import type { IHumanMouthLiningField } from "./IHumanMouthLiningField";
import type { IHumanSkinSubStageProfile } from "./IHumanSkinSubStageProfile";
import type { IHumanTongueBinding } from "./IHumanTongueBinding";
import type { IHumanTongueRest } from "./IHumanTongueRest";
import type { IHumanTongueRig } from "./IHumanTongueRig";
import type { IPrepareHumanSkinOptions } from "./IPrepareHumanSkinOptions";
import type { IRegisteredHumanSkinRig } from "./IRegisteredHumanSkinRig";
import { anchorHumanSkinRows } from "./anchorHumanSkinRows";
import { quantizeSkinWeightRowU16 } from "./archive/quantizeSkinWeightRowU16";
import { quantizeSkinWeightsU16 } from "./archive/quantizeSkinWeightsU16";
import { viewPreparedMesh } from "./archive/viewPreparedMesh";
import { compactHumanSkin } from "./compactHumanSkin";
import { compactHumanSkinTargets } from "./compactHumanSkinTargets";
import { copyHumanSkinSurface } from "./copyHumanSkinSurface";
import { createHumanHarmonicProfile } from "./createHumanHarmonicProfile";
import { deriveHumanJawRig } from "./deriveHumanJawRig";
import { deriveHumanSkinSkeleton } from "./deriveHumanSkinSkeleton";
import { deriveHumanTongueRig } from "./deriveHumanTongueRig";
import { deriveHumanTongueSlides } from "./deriveHumanTongueSlides";
import { deriveHumanVisemeJaws } from "./deriveHumanVisemeJaws";
import { deriveRegisteredHumanJaw } from "./deriveRegisteredHumanJaw";
import { fillHumanMouthLining } from "./fillHumanMouthLining";
import { humanVisemeJoints } from "./humanVisemeJoints";
import { prepareHumanJawPose } from "./prepareHumanJawPose";
import { prepareHumanJawRedistribution } from "./prepareHumanJawRedistribution";
import { prepareHumanJawTargets } from "./prepareHumanJawTargets";
import { prepareHumanLipContact } from "./prepareHumanLipContact";
import { prepareHumanLipSeal } from "./prepareHumanLipSeal";
import { prepareHumanMouthTargets } from "./prepareHumanMouthTargets";
import { prepareHumanNasalVisibility } from "./prepareHumanNasalVisibility";
import { prepareHumanPhysicalVertices } from "./prepareHumanPhysicalVertices";
import { prepareHumanSkinTargetShape } from "./prepareHumanSkinTargetShape";
import { prepareHumanSkinWelds } from "./prepareHumanSkinWelds";
import { prepareHumanTongueContacts } from "./prepareHumanTongueContacts";
import { readHumanMouthRimSides } from "./readHumanMouthRimSides";
import { registeredBodyCorrectives } from "./registeredBodyCorrectives";
import { restoreHumanSkin } from "./restoreHumanSkin";
import { solveHumanVisemeTongues } from "./solveHumanVisemeTongues";
import { splitHumanMouthLining } from "./splitHumanMouthLining";
import { supportsHumanJawChannel } from "./supportsHumanJawChannel";
import { swapSkinJointSide } from "./swapSkinJointSide";
import { truncateAndNormalizeWeights } from "./truncateAndNormalizeWeights";

/**
 * Prepare an immutable skinned realistic Human from a realized neutral skin
 * mesh and its anatomical segment frames.
 *
 * Every per-vertex table is a flat typed or number array indexed by vertex,
 * owner or palette joint; objects are built only where an API returns one.
 * Each stage's wall-clock time is recorded in `stages`.
 * The internal row observer sees the final raw-to-retained map, or null
 * when all source rows survive. Its own work is excluded from stage time.
 */
export function prepareHumanSkin(
  source: Pick<
    IAutoMovieConstructionRealization.IMesh,
    "positions" | "indices" | "coordinates" | "owners"
  > | IRegisteredHumanConstruction.IPacked["mesh"],
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  options: IPrepareHumanSkinOptions,
  onRemap?: (rawToRetained: Int32Array | null) => void,
  registered?: IRegisteredHumanSkinRig,
): IAutoMovieHumanPreparedSkin {
  const revision: string = options.revision ?? "default";
  const skeletonId: string = registered?.skeleton.id ?? options.skeletonId ?? "human-realistic";
  const method = "linear" as const;
  const stages: IAutoMovieHumanSkinPreparationStage[] = [];
  let clock: number = performance.now();
  function lap(stage: AutoMovieHumanSkinPreparationStageName): void {
    const now: number = performance.now();
    const elapsed: number = now - clock;
    stages.push({ stage, milliseconds: elapsed });
    if (options.onStage === undefined) clock = now;
    else {
      options.onStage({ stage, milliseconds: elapsed });
      clock = performance.now();
    }
  }
  const observeSubStage:
    | ((entry: IHumanSkinSubStageProfile) => void)
    | undefined = options.onSubStage;
  const emitSubStage:
    | ((entry: IHumanSkinSubStageProfile) => void)
    | undefined =
    observeSubStage === undefined
      ? undefined
      : (entry: IHumanSkinSubStageProfile): void => {
          const start: number = performance.now();
          observeSubStage(entry);
          clock += performance.now() - start;
        };

  const { faceLandmarks }: IPrepareHumanSkinOptions = options;
  const eye: IAutoMovieHumanSegmentFrame | undefined = frames.get("eye");
  if (eye === undefined)
    throw new Error('prepareHumanSkin: missing segment frame "eye".');
  const leftEye: IAutoMovieHumanSegmentFrame | undefined = options.leftFrames?.get(
    "eye",
  );
  if (options.leftFrames !== undefined && leftEye === undefined)
    throw new Error('prepareHumanSkin: missing left segment frame "eye".');
  const pivot: AutoMovieVector3Tuple | undefined = registered?.jointPositions.get("jaw");
  if (registered && !pivot) throw new Error("Missing native jaw pivot.");
  const jaw: IHumanJawRig = options.jaw === undefined
    ? deriveHumanJawRig(
        leftEye === undefined
          ? eye.origin
          : [
              (eye.origin[0] + leftEye.origin[0]) / 2,
              (eye.origin[1] + leftEye.origin[1]) / 2,
              0,
            ],
        options.mouth,
        undefined,
        pivot,
      )
    : deriveRegisteredHumanJaw(options.mouth, options.jaw, pivot);
  let mouth: IPrepareHumanSkinOptions["mouth"] = options.mouth;
  if (jaw.registration) {
    // Only the sagittal anatomy carries a 2D pivot. Intersect the
    // registered rotation axis with z = 0. The rig retains the 3D line.
    const axis: AutoMovieVector3Tuple = jaw.registration.axes[2];
    const distance: number = jaw.pivot[2] / axis[2];
    mouth = {
      ...mouth,
      jaw: [
        (jaw.pivot[0] - axis[0] * distance) * 1000,
        (jaw.pivot[1] - axis[1] * distance) * 1000,
      ],
    };
  }
  const native: IHumanDerivedSkinRig = deriveHumanSkinSkeleton(
    frames, jaw, skeletonId, options.leftFrames, registered,
  );
  const rig: IHumanDerivedSkinRig = registered === undefined
    ? native : alignHumanSkinJoints(native, registered);
  const resolveRest: ReturnType<typeof AutoMovieGeometryKinematicsOperations.prepareResolvePose> = AutoMovieGeometryKinematicsOperations.prepareResolvePose(
    rig.skeleton,
    rig.jointAxes,
    rig.restFrames,
  );
  const restBones: readonly IAutoMovieResolvedBone[] = resolveRest({
    skeleton: skeletonId,
    root: null,
    joints: [],
  });
  // The tongue's helpers ride the jaw, on which its base lies.
  const jawRest: IAutoMovieResolvedBone = restBones.find(
    (b: IAutoMovieResolvedBone): boolean => b.bone === "jaw",
  )!;
  const jawFrame: Parameters<typeof deriveHumanTongueRig>[2] = {
    position: [
      jawRest.worldPosition.x,
      jawRest.worldPosition.y,
      jawRest.worldPosition.z,
    ],
    rotation: [
      jawRest.worldRotation.x,
      jawRest.worldRotation.y,
      jawRest.worldRotation.z,
      jawRest.worldRotation.w,
    ],
  };
  const tongue: IHumanTongueRig = deriveHumanTongueRig(
    mouth.tongue,
    jaw.headTurn,
    jawFrame,
    undefined,
    mouth,
  );
  const body: IAutoMovieHelperBone[] = deriveHumanBodyRig(restBones);
  // The lids' helpers join once the skin shows where the lids meet.
  const helpers: IAutoMovieHelperBone[] = [
    ...(rig.skeleton.helpers ?? []),
    ...tongue.helpers,
    ...body,
  ];
  lap("skeleton");

  // All following fields address the vertices of the surviving surface.
  const mesh: ReturnType<typeof copyHumanSkinSurface> = copyHumanSkinSurface(
    source,
    onRemap === undefined
      ? undefined
      : (map): void => {
          const start: number = performance.now();
          onRemap(map);
          clock += performance.now() - start;
        },
  );
  const vertexCount: number = mesh.positions.length / 3;
  const ownerCount: number = mesh.owners.length;

  const coordinates: Float64Array = mesh.normalizedCoordinates;
  const lidMargins = options.lidMargins === undefined ? undefined : Object.fromEntries(
    Object.entries(options.lidMargins).map(([name, margin]) => {
      const owner: number = mesh.owners.indexOf(name);
      const anterior: number = mesh.normalize(owner, margin.anterior);
      const posterior: number = mesh.normalize(owner, margin.posterior);
      if (
        !(owner >= 0 && anterior > 0 && anterior < posterior && posterior < 1)
      )
        throw new Error("Invalid eyelid margin stations");
      return [name, { anterior, posterior }] as const;
    }),
  );
  lap("coordinates");

  const palette: AutoMovieSkinJoint[] = [
    ...rig.skeleton.bones.map((bone: IAutoMovieBone): AutoMovieSkinJoint => bone.bone),
    ...body.map(
      (helper: IAutoMovieHelperBone): AutoMovieSkinJoint => helper.bone,
    ),
  ];
  const paletteIndex: Map<AutoMovieSkinJoint, number> = new Map(
    palette.map(
      (j: AutoMovieSkinJoint, i: number): [AutoMovieSkinJoint, number] => [
        j,
        i,
      ],
    ),
  );

  // Join the body weights' seam copies on a 10-micrometre grid. Opposite lip
  // rims can share one of those cells when the mouth closes. Use the engine's
  // nanometre topology for physical aliases, jaw weights and facial motion
  // to keep the two sides of the fissure independent.
  // A registered surface shares indices across actual seams. Two of its rows
  // at the same place can be opposite sides of a closed aperture.
  let shared: Int32Array | undefined;
  if (registered) {
    shared = new Int32Array(vertexCount);
    for (let i: number = 0; i < vertexCount; ++i) shared[i] = i;
  }
  const { micro, nano } = shared
    ? { micro: shared, nano: shared }
    : prepareHumanSkinWelds(mesh.positions);
  const anchored: ReturnType<typeof anchorHumanSkinRows> = anchorHumanSkinRows({
    owners: mesh.owners,
    coordinates: mesh.coordinates,
    coincident: micro,
    slots: paletteIndex,
  });
  lap("weights");

  // The registered surface uses the same rest normals as the drawn skin.
  const { positions, indices }: IAutoMovieConstructionRealization.IMesh = mesh;
  const normals: number[] = computeSmoothNormals(positions, indices);
  lap("normals");

  const binding: IHumanBodyWeightBinding = {
    positions,
    normals,
    indices,
    jointPositions: rig.jointPositions,
    coincident: micro,
    palette,
    // SOMA-X 01ab5b5 soma/procedural_transforms.py:517-584 reduces donor
    // weights onto their closest retained parent. The donor's Chest rides
    // Spine2 (mapHumanSomaJoints). transferHumanBodyWeights sums both
    // shares before packing, without supplying a synthetic TPS landmark.
    paletteIndex: registered
      ? new Map(paletteIndex).set("upperChest", paletteIndex.get("chest")!)
      : paletteIndex,
    boneIndices: anchored.boneIndices,
    weights: anchored.weights,
    rows: createHumanBodyWeightDenseRows(vertexCount),
  };
  const registration: IHumanBodyTemplateRegistration | null =
    transferHumanBodyWeights(binding, emitSubStage);
  lap("bodyTransfer");
  const tBodyWeights: number =
    emitSubStage === undefined ? 0 : performance.now();
  const stride = 8 as const;
  const boneIndices: number[] = new Array<number>(vertexCount * stride);
  const weights: number[] = new Array<number>(vertexCount * stride);
  packHumanBodySkinWeights({
    ...binding,
    boneIndices: anchored.boneIndices,
    weights: anchored.weights,
    slots: stride,
    outBoneIndices: boneIndices,
    outWeights: weights,
  });
  // Vertices of the two sides answer for each other only on a symmetric rest.
  const pairs: Int32Array = reflectsHumanRest(restBones)
    ? pairHumanSkinSides(positions, micro)
    : new Int32Array(vertexCount).fill(-1);
  // The donor's shares stay as SOMA-X 01ab5b5 trained its correctives on them.
  if (registration !== null)
    mirrorHumanSkinWeights(binding, pairs, boneIndices, weights);
  splitHumanMouthLining({
    positions,
    coordinates: mesh.coordinates,
    owners: mesh.owners,
    mouth,
    head: paletteIndex.get("head")!,
    jaw: paletteIndex.get("jaw")!,
    boneIndices,
    weights,
  });
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "bodyWeights",
      subStage: "pack",
      milliseconds: performance.now() - tBodyWeights,
      counts: {
        vertices: vertexCount,
        stride,
        paletteJoints: palette.length,
      },
    });
  }
  lap("bodyWeights");

  const correctives: IAutoMovieMeshSkinCorrectives | undefined =
    registration === null
      ? undefined
      : registered
        ? {
            ...reflectHumanBodyCorrectives(
              registeredBodyCorrectives(binding, restBones, registration),
              pairs,
            ),
            folds: deriveHumanSkinFolds(binding, restBones),
          }
        : bindHumanBodyCorrectives(binding, restBones, registration);
  lap("bodyCorrectives");

  // Share the globe in the bone's rest frame between the lids and the model.
  const eyeMeshes: IAutoMovieHumanPreparedSkinEye[] = (
    options.eyePieces ?? []
  ).map((
    piece: NonNullable<IPrepareHumanSkinOptions["eyePieces"]>[number],
  ): IAutoMovieHumanPreparedSkinEye => {
    const bone: "leftEye" | "rightEye" = piece.name.endsWith(".mirror")
      ? "leftEye"
      : "rightEye";
    const mesh: IAutoMovieMesh = rigidMesh(piece, rig.jointPositions.get(bone)!);
    return {
      bone,
      name: piece.name,
      mesh: { ...mesh, colors: paintHumanEyeGlobe(mesh.positions) },
    };
  });
  lap("eyes");

  // HM08's face bound to the skin, and its head and jaw weights carried onto
  // the face, as MPFB2 carries a proxy's weights from its base mesh.
  const tRim: number = emitSubStage === undefined ? 0 : performance.now();
  const crease: Map<number, number> = new Map();
  const rimSides: Int8Array = readHumanMouthRimSides(
    mesh.indices,
    mesh.coordinates,
    mesh.owners,
    crease,
    mesh.positions,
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
          ...deriveHumanLidMargins(mesh, options.lidMargins),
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
        });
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
      options.lidMargins,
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
    deriveHumanTongueSlides([...jaw.channels, ...visemeJaws], jawFrame.rotation);

  const skeleton: IAutoMovieSkeleton = {
    ...rig.skeleton,
    helpers: skeletonHelpers.map((helper: IAutoMovieHelperBone): IAutoMovieHelperBone =>
      helper.bone === "tongueBase" ? { ...helper, slide: slides.range } : helper),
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

  // The projector bakes pure flexion without morph weights. It needs the
  // final jaw binding, but neither the expression targets nor mouth meshes.
  function prepareContact(): IHumanImplicitContact {
    const observe: ((part: string) => void) | undefined =
      options.onContactProgress;
    // How the work is watched and divided does not decide the contact.
    type IInput = Omit<Parameters<typeof prepareHumanImplicitContact>[0], "divide" | "onProgress">;
    const run = (input: IInput): IHumanImplicitContact =>
      prepareHumanImplicitContact({
        ...input,
        divide: options.divide,
        onProgress:
          observe === undefined
            ? undefined
            : (part: string): void => {
                const start: number = performance.now();
                observe(part);
                clock += performance.now() - start;
              },
      });
    const input: IInput = {
      mesh: boundMesh,
      skeleton,
      restBones,
      jointAxes: rig.jointAxes,
      restFrames: rig.restFrames,
      coordinates: mesh.coordinates,
      owners: mesh.owners,
      lining: HUMAN_MOUTH_LINING_OWNERS,
    };
    return options.keep === undefined ? run(input) : options.keep("contact", run, input);
  }
  const { face, articulation }: IHumanJawTargets =
    prepareHumanJawTargets({
      face: carried.filter(
        (t: IAutoMovieMeshMorphTarget): boolean =>
          !motions.has(t.name) && !lids?.sides.some(
            (side: IHumanLidRig.ISide): boolean =>
              LID_TARGETS.test(t.name) &&
              t.name.endsWith(side.eye === "leftEye" ? "Left" : "Right"),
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
  const bound: Uint8Array = new Uint8Array(vertexCount);
  for (const v of region.lining) bound[v] = 1;
  for (const v of liningField?.vertices ?? followers?.vertices ?? []) bound[v] = 0;
  for (const v of liningField?.crease.keys() ?? []) bound[v] = 0;
  const seal: IHumanLipSeal | null = prepareHumanLipSeal({
    positions,
    indices,
    coincident: nano,
    rimSides,
    bound,
    // The orbicularis oris spans the upper lip from its edge to the nose's base.
    reach: (mouth.subnasale - mouth.stomion) / 1000,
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
            speech: visemeJaws.flatMap((spoken: IHumanJawRig.IMotion): [IAutoMovieMeshMorphTarget, number][] => {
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
    ...prepareHumanCalfTargets({
      positions,
      normals,
      indices,
      jointPositions: rig.jointPositions,
    }),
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
    const slide: IAutoMovieJointMotion | undefined = slides.motions.get(channel);
    if (slide !== undefined) expressionJoints.push({ channel, ...slide });
  }
  expressionJoints.push(
    ...tongue.expressionJoints,
    ...(lids?.expressionJoints ?? []),
  );
  lap("faceUnits");

  // The upper teeth and gum follow the skull. The lower arch follows the
  // jaw, and the tongue blends its base with its other helpers. A jaw channel
  // slides the lower arch by the motion left after the joint turn, and the
  // tongue's base by the same.
  const tMouthPieces: number =
    emitSubStage === undefined ? 0 : performance.now();
  const shifts: IMouthSlide[] = [...jaw.channels, ...visemeJaws]
    .filter(
      (channel: IHumanJawRig.IMotion): boolean =>
        Math.hypot(...channel.residual) > SIGNIFICANT_SHIFT_METRES,
    )
    .map(
      (channel: IHumanJawRig.IMotion): IMouthSlide => {
        // The target shifts the rest place by R^-1 r, which the joint's turn
        // R carries to the residual slide r.
        const [x, y, z, w]: AutoMovieQuaternionTuple = channel.rotation;
        return {
          name: channel.channel,
          shift: rotate([-x, -y, -z, w], channel.residual),
        };
      },
    );
  let tongueRest: IHumanTongueRest | undefined;
  const mouthMeshes: IAutoMovieHumanPreparedSkinMouthPart[] = (
    options.mouthPieces ?? []
  ).map((
    piece: NonNullable<IPrepareHumanSkinOptions["mouthPieces"]>[number],
  ): IAutoMovieHumanPreparedSkinMouthPart => {
    const bone: "head" | "jaw" = piece.name.endsWith(".upper") ? "head" : "jaw";
    let binding: IHumanTongueBinding | null = null;
    if (piece.name === "mouth.tongue") {
      tongueRest = {
        mouth,
        thickness: (mouth.tongue.dorsum - mouth.tongue.floor) / 1000,
      };
      // A wave one thickness long keeps half its amplitude, as on the body:
      // the Helmholtz response is 1 / (1 + (k r)^2).
      binding = {
        weigh: tongue.weigh,
        radius: tongueRest.thickness / (2 * Math.PI),
      };
    }
    return {
      bone,
      name: piece.name,
      material: piece.name.startsWith("mouth.teeth.")
        ? "human.enamel"
        : piece.name.startsWith("mouth.gum.")
          ? "human.gingiva"
          : "human.tongue",
      mesh: skinnedMesh(
        piece,
        bone,
        method,
        bone === "jaw" && binding === null ? shifts : [],
        binding,
      ),
    };
  });
  // The lining (`HUMAN_MOUTH_LINING_OWNERS`) is mucosa: its vertices tint the
  // skin material and every other vertex stays white.
  if (emitSubStage !== undefined) {
    let mouthVertices: number = 0;
    let tongueVertices: number = 0;
    for (const part of mouthMeshes) {
      const count: number = part.mesh.positions.length / 3;
      mouthVertices += count;
      if (part.name === "mouth.tongue") tongueVertices += count;
    }
    emitSubStage({
      stage: "mouth",
      subStage: "skinPieces",
      milliseconds: performance.now() - tMouthPieces,
      counts: {
        pieces: mouthMeshes.length,
        vertices: mouthVertices,
        tongueVertices,
        slides: shifts.length,
      },
    });
  }
  const tMouthColors: number =
    emitSubStage === undefined ? 0 : performance.now();
  const lining: Uint8Array = new Uint8Array(ownerCount);
  mesh.owners.forEach((name: string, oi: number): void => {
    if (HUMAN_MOUTH_LINING_OWNERS.has(name)) lining[oi] = 1;
  });
  let colors: number[] | null = null;
  let mucosaVertices: number = 0;
  for (let v: number = 0; v < vertexCount; ++v) {
    if (lining[mesh.coordinates[3 * v]!] === 0) continue;
    if (emitSubStage !== undefined) ++mucosaVertices;
    colors ??= new Array<number>(3 * vertexCount).fill(1);
    colors[3 * v] = MUCOSA_TINT[0];
    colors[3 * v + 1] = MUCOSA_TINT[1];
    colors[3 * v + 2] = MUCOSA_TINT[2];
  }
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "mouth",
      subStage: "mucosaColors",
      milliseconds: performance.now() - tMouthColors,
      counts: {
        vertices: vertexCount,
        liningVertices: mucosaVertices,
      },
    });
  }
  lap("mouth");
  colors = prepareHumanNasalVisibility(mesh, normals, colors);

  const bodyMesh: IAutoMovieMesh = {
    positions,
    normals,
    uvs: null,
    ...(colors === null ? {} : { colors }),
    indices,
    ...(physicalVertices === undefined ? {} : { physicalVertices }),
    skin: boundMesh.skin,
    ...(targets.length === 0 ? {} : { targets }),
  };

  if (options.contact !== false) {
    const implicit: IHumanImplicitContact = prepareContact();
    if (implicit.targets.length > 0)
      bodyMesh.targets = [...(bodyMesh.targets ?? []), ...implicit.targets];
    if (implicit.contact !== null) bodyMesh.contact = implicit.contact;
    lap("contact");
  }

  const tModelAssemble: number =
    emitSubStage === undefined ? 0 : performance.now();
  const parts: IAutoMovieModelPart[] = [
    {
      id: "body",
      name: "body",
      geometry: { type: "mesh", mesh: bodyMesh },
      material: "human.skin",
      attachedBone: null,
      transform: null,
    },
    ...eyeMeshes.map(
      (eye: IAutoMovieHumanPreparedSkinEye): IAutoMovieModelPart => ({
        id: eye.name,
        name: eye.name,
        geometry: { type: "mesh", mesh: eye.mesh },
        material: "human.eye",
        attachedBone: eye.bone,
        transform: null,
      }),
    ),
    ...mouthMeshes.map(
      (part: IAutoMovieHumanPreparedSkinMouthPart): IAutoMovieModelPart => ({
        id: part.name,
        name: part.name,
        geometry: { type: "mesh", mesh: part.mesh },
        material: part.material,
        attachedBone: null,
        transform: null,
      }),
    ),
  ];

  const model: IAutoMovieModel = {
    id: `human.skin.${revision}`,
    name: `human.skin.${revision}`,
    origin: "generated",
    asset: null,
    parts,
    skeleton,
    expressionJoints,
    ...(visemeJoints.length === 0 ? {} : { visemeJoints }),
    // The gaze turns the eyes over their whole range of motion.
    lookAt: {
      type: "bone",
      horizontalInner: HUMAN_EYE_TURN.inner,
      horizontalOuter: HUMAN_EYE_TURN.outer,
      verticalDown: HUMAN_EYE_TURN.down,
      verticalUp: HUMAN_EYE_TURN.up,
    },
    body: null,
    materials: [
      {
        id: "human.skin",
        name: "human.skin",
        baseColor: SKIN_BASE,
        metallic: 0,
        roughness: 0.75,
        emissive: null,
        opacity: 1,
        baseColorTexture: null,
        doubleSided: false,
      },
      {
        id: "human.eye",
        name: "human.eye",
        baseColor: { r: 0.94, g: 0.94, b: 0.95, a: 1, hex: null },
        metallic: 0,
        roughness: 0.15,
        emissive: null,
        opacity: 1,
        baseColorTexture: null,
        doubleSided: false,
      },
      ...(mouthMeshes.length === 0 ? [] : HUMAN_MOUTH_MATERIALS),
    ],
  };

  function incisorShift(
    channel: IHumanJawRig.IChannel["channel"],
    axis: 0 | 1 | 2,
  ): number {
    return (
      jaw.channels.find(
        (c: IHumanJawRig.IChannel): boolean => c.channel === channel,
      )?.incisorShift[axis] ?? 0
    );
  }

  const data: Omit<
    IAutoMovieHumanPreparedSkin,
    "coordinate" | "locate" | "instantiate"
  > = {
    revision,
    stages,
    skeleton,
    jointAxes: rig.jointAxes,
    restFrames: rig.restFrames,
    restBones,
    model,
    bodyMesh,
    eyeMeshes,
    mouthMeshes,
    coordinates,
    ...(lidMargins === undefined ? {} : { lidMargins }),
    owners: mesh.owners,
    jaw: jaw.registration?.metric ?? {
      type: "chord",
      reach: jaw.reach * 1000,
      protrusion: incisorShift("jawForward", 0) * 1000,
      lateral:
        ((incisorShift("jawRight", 2) - incisorShift("jawLeft", 2)) / 2) *
        1000,
    },
    tongueMotions: tongue.motions,
    mouth,
    constructionDiagnostics: options.diagnostics ?? [],
    pieceDiagnostics: options.pieceDiagnostics ?? {},
  };
  // Quantize base mesh attributes before baking consonant tongue contacts so
  // the single prepared strain operator, baked targets and decoded archives
  // share the same Float32 rest geometry and octahedral normals.
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "model",
      subStage: "assemble",
      milliseconds: performance.now() - tModelAssemble,
      counts: {
        parts: parts.length,
        eyeMeshes: eyeMeshes.length,
        mouthMeshes: mouthMeshes.length,
      },
    });
  }
  const tCompact: number = emitSubStage === undefined ? 0 : performance.now();
  compactHumanSkin(data);
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "model",
      subStage: "compact",
      milliseconds: performance.now() - tCompact,
      counts: {
        bodyVertices: vertexCount,
        bodyTargets: bodyMesh.targets?.length ?? 0,
        eyeMeshes: eyeMeshes.length,
        mouthMeshes: mouthMeshes.length,
      },
    });
  }
  const tongueMesh: IAutoMovieMesh | undefined = mouthMeshes.find(
    (part: IAutoMovieHumanPreparedSkinMouthPart): boolean =>
      part.name === "mouth.tongue",
  )?.mesh;
  let tongueStrain: AutoMovieGeometryImplicitSkinning.IMeshContact | undefined;
  if (
    tongueRest !== undefined &&
    tongueMesh !== undefined &&
    tongueMesh.skin?.strain !== undefined &&
    mesh.owners.some((name) => name.startsWith("mouth."))
  ) {
    const tTongueContacts: number =
      emitSubStage === undefined ? 0 : performance.now();
    tongueStrain = AutoMovieGeometryImplicitSkinning.prepareMeshContact(
      viewPreparedMesh(tongueMesh),
      restBones,
      skeleton.helpers,
    );
    prepareHumanTongueContacts(
      data,
      tongueRest.mouth,
      tongueMesh,
      tongueStrain.instantiatePositions(),
      tongueRest.thickness,
    );
    compactHumanSkinTargets(tongueMesh.targets);
    if (emitSubStage !== undefined) {
      emitSubStage({
        stage: "model",
        subStage: "tongueContacts",
        milliseconds: performance.now() - tTongueContacts,
        counts: {
          tongueTargets: tongueMesh.targets?.length ?? 0,
        },
      });
    }
  }
  const tRestore: number = emitSubStage === undefined ? 0 : performance.now();
  const prepared: IAutoMovieHumanPreparedSkin = restoreHumanSkin(
    data,
    tongueStrain,
  );
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "model",
      subStage: "restore",
      milliseconds: performance.now() - tRestore,
      counts: {
        coordinateCount: coordinates.length,
      },
    });
  }
  lap("model");
  return prepared;
}
/**
 * The carried lid and gaze targets the lid helpers and their correctives
 * replace.
 */
const LID_TARGETS: RegExp =
  /^(eye(Blink|Wide|Squint|Look(Up|Down|In|Out))|cheekSquint)(Left|Right)$/;

/** Colour of the prepared skin before a wearer's pigment, linear RGB. ESTIMATE. */
const SKIN_BASE: IAutoMovieColor = { r: 0.85, g: 0.72, b: 0.64, a: 1, hex: null };

/** Colour of the gums, linear RGB. */
const GUM: IAutoMovieColor = HUMAN_MOUTH_MATERIALS.find(
  ({ id }): boolean => id === "human.gingiva",
)!.baseColor;

/**
 * Vertex tint that turns the skin material into oral mucosa, linear RGB.
 *
 * ESTIMATE: the lining takes the measured colour of the gums, since no
 * measurement of the lining itself was found.
 */
const MUCOSA_TINT: readonly [number, number, number] =
  [GUM.r / SKIN_BASE.r, GUM.g / SKIN_BASE.g, GUM.b / SKIN_BASE.b];

/** A jaw channel's slide of the lower mouth parts. */
interface IMouthSlide {
  /** The channel, which names the target. */
  name: string;

  /** The rest-space shift, metres. */
  shift: number[];
}

/**
 * MPFB2 drops shifts below `SIGNIFICANT_SHIFT_MINIMUM`, 0.0001 HM08 units,
 * 1e-5 m (mpfb2 d9648f3, `src/mpfb/services/faceservice.py`).
 */
const SIGNIFICANT_SHIFT_METRES: number = 1e-5;

/**
 * A mouth piece's rest mesh skinned to its bone, or to the joints `tongue.weigh`
 * gives each vertex, with smooth normals and a target per slide that shifts
 * every vertex alike.
 */
function skinnedMesh(
  piece: NonNullable<IPrepareHumanSkinOptions["mouthPieces"]>[number],
  bone: "head" | "jaw",
  method: "linear" | "dual-quaternion",
  slides: readonly IMouthSlide[],
  tongue: IHumanTongueBinding | null,
): IAutoMovieMesh {
  const positions: number[] = Array.from(piece.positions);
  const indices: number[] = Array.from(piece.indices);
  const count: number = positions.length / 3;
  const seat: AutoMovieSkinJoint = tongue === null ? bone : "tongueBase";
  const joints: AutoMovieSkinJoint[] = [seat];
  const jointIndex: Map<AutoMovieSkinJoint, number> = new Map([[seat, 0]]);
  const boneIndices: number[] = new Array<number>(4 * count).fill(0);
  const weights: number[] = new Array<number>(4 * count).fill(0);
  const point: AutoMovieVector3Tuple = [0, 0, 0];
  for (let v: number = 0; v < count; ++v) {
    if (tongue === null) {
      weights[4 * v] = 1;
      continue;
    }
    point[0] = positions[3 * v]!;
    point[1] = positions[3 * v + 1]!;
    point[2] = positions[3 * v + 2]!;
    const binding: IAutoMovieHumanSkinWeightBinding =
      truncateAndNormalizeWeights(tongue.weigh(point), seat, swapSkinJointSide);
    for (let k: number = 0; k < 4; ++k) {
      const joint: AutoMovieSkinJoint = binding.joints[k];
      let index: number | undefined = jointIndex.get(joint);
      if (index === undefined) {
        index = joints.length;
        joints.push(joint);
        jointIndex.set(joint, index);
      }
      boneIndices[4 * v + k] = index;
      weights[4 * v + k] = binding.weights[k];
    }
  }
  const compactWeights: number[] | Float32Array =
    tongue === null ? weights : quantizeSkinWeightsU16(weights, 4);
  return {
    positions,
    normals: computeSmoothNormals(positions, indices),
    uvs: null,
    indices,
    skin: {
      joints, boneIndices, weights: compactWeights, method,
      // One screening length across the tongue, including the share of its base.
      ...(tongue === null ? {} : {
        strain: { maximum: 2, radii: new Array<number>(joints.length).fill(tongue.radius) },
      }),
    },
    ...(slides.length === 0
      ? {}
      : {
          targets: slides.map(
            (slide: IMouthSlide): IAutoMovieMeshMorphTarget => ({
              name: slide.name,
              positions: Array.from(
                { length: 3 * count },
                (_: unknown, k: number): number => slide.shift[k % 3]!,
              ),
              normals: null,
            }),
          ),
        }),
  };
}

/** Turn a vector by a unit quaternion `[x, y, z, w]`. */
function rotate(
  q: readonly [number, number, number, number],
  p: readonly number[],
): number[] {
  const [x, y, z, w]: typeof q = q;
  const tx: number = 2 * (y * p[2]! - z * p[1]!);
  const ty: number = 2 * (z * p[0]! - x * p[2]!);
  const tz: number = 2 * (x * p[1]! - y * p[0]!);
  return [
    p[0]! + w * tx + (y * tz - z * ty),
    p[1]! + w * ty + (z * tx - x * tz),
    p[2]! + w * tz + (x * ty - y * tx),
  ];
}

/** A rigid piece's mesh about its bone's rest origin, with smooth normals. */
function rigidMesh(
  piece: NonNullable<IPrepareHumanSkinOptions["eyePieces"]>[number],
  origin: AutoMovieVector3Tuple,
): IAutoMovieMesh {
  const local: number[] = new Array<number>(piece.positions.length);
  for (let v: number = 0; v < piece.positions.length; v += 3) {
    local[v] = piece.positions[v]! - origin[0];
    local[v + 1] = piece.positions[v + 1]! - origin[1];
    local[v + 2] = piece.positions[v + 2]! - origin[2];
  }
  const indices: number[] = Array.from(piece.indices);
  return {
    positions: local,
    normals: computeSmoothNormals(local, indices),
    uvs: null,
    indices,
    skin: null,
  };
}

function computeSmoothNormals(
  positions: readonly number[],
  indices: readonly number[],
): number[] {
  const normals: Float64Array = new Float64Array(positions.length);
  for (let i: number = 0; i < indices.length; i += 3) {
    const ia: number = indices[i]! * 3;
    const ib: number = indices[i + 1]! * 3;
    const ic: number = indices[i + 2]! * 3;
    const abx: number = positions[ib]! - positions[ia]!;
    const aby: number = positions[ib + 1]! - positions[ia + 1]!;
    const abz: number = positions[ib + 2]! - positions[ia + 2]!;
    const acx: number = positions[ic]! - positions[ia]!;
    const acy: number = positions[ic + 1]! - positions[ia + 1]!;
    const acz: number = positions[ic + 2]! - positions[ia + 2]!;
    const nx: number = aby * acz - abz * acy;
    const ny: number = abz * acx - abx * acz;
    const nz: number = abx * acy - aby * acx;
    normals[ia] = normals[ia]! + nx;
    normals[ia + 1] = normals[ia + 1]! + ny;
    normals[ia + 2] = normals[ia + 2]! + nz;
    normals[ib] = normals[ib]! + nx;
    normals[ib + 1] = normals[ib + 1]! + ny;
    normals[ib + 2] = normals[ib + 2]! + nz;
    normals[ic] = normals[ic]! + nx;
    normals[ic + 1] = normals[ic + 1]! + ny;
    normals[ic + 2] = normals[ic + 2]! + nz;
  }
  const out: number[] = new Array<number>(positions.length);
  for (let v: number = 0; v < positions.length; v += 3) {
    const nx: number = normals[v]!;
    const ny: number = normals[v + 1]!;
    const nz: number = normals[v + 2]!;
    const len: number = Math.hypot(nx, ny, nz);
    if (len > 1e-12) {
      out[v] = nx / len;
      out[v + 1] = ny / len;
      out[v + 2] = nz / len;
    } else {
      out[v] = 0;
      out[v + 1] = 1;
      out[v + 2] = 0;
    }
  }
  return out;
}
