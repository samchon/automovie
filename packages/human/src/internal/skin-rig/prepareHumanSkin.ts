import {
  AutoMovieCoreImplicitSkinning,
  AutoMovieCoreKinematics,
} from "@automovie/core";
import type {
  AutoMovieHumanSkinPreparationStageName,
  AutoMovieQuaternionTuple,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieBone,
  IAutoMovieConstructionRealization,
  IAutoMovieExpressionJoint,
  IAutoMovieHelperBone,
  IAutoMovieHelperDriver,
  IAutoMovieHelperDriverPose,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieHumanPreparedSkinMouthPart,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSkinDiscardSummary,
  IAutoMovieHumanSkinPreparationStage,
  IAutoMovieHumanSkinWeightBinding,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshPhysicalVertices,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
  IAutoMovieVisemeJoint,
} from "@automovie/interface";

import type { IHumanBodyRig } from "../body-rig/IHumanBodyRig";
import { boundHumanBodyDrivers } from "../body-rig/boundHumanBodyDrivers";
import { deriveHumanBodyRig } from "../body-rig/deriveHumanBodyRig";
import { shareHumanBodySkinWeights } from "../body-rig/shareHumanBodySkinWeights";
import type { IHumanBodyWeightBinding } from "../body-weights/IHumanBodyWeightBinding";
import type { IHumanBodyWeightDenseRows } from "../body-weights/IHumanBodyWeightDenseRows";
import { createHumanBodyWeightDenseRows } from "../body-weights/createHumanBodyWeightDenseRows";
import { humanBodyTransferColumns } from "../body-weights/humanBodyTransferColumns";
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
import type { IHumanImplicitContact } from "../self-contact/IHumanImplicitContact";
import { prepareHumanImplicitContact } from "../self-contact/prepareHumanImplicitContact";
import { HUMAN_MOUTH_LINING_OWNERS } from "./HUMAN_MOUTH_LINING_OWNERS";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import type { IHumanHarmonicProfile } from "./IHumanHarmonicProfile";
import type { IHumanJawRig } from "./IHumanJawRig";
import type { IHumanJawTargets } from "./IHumanJawTargets";
import type { IHumanMouthLiningField } from "./IHumanMouthLiningField";
import type { IHumanSkinSlotTables } from "./IHumanSkinSlotTables";
import type { IHumanSkinSubStageProfile } from "./IHumanSkinSubStageProfile";
import type { IHumanSkinWeightKernel } from "./IHumanSkinWeightKernel";
import type { IHumanTongueBinding } from "./IHumanTongueBinding";
import type { IHumanTongueRest } from "./IHumanTongueRest";
import type { IHumanTongueRig } from "./IHumanTongueRig";
import type { IPrepareHumanSkinOptions } from "./IPrepareHumanSkinOptions";
import { quantizeSkinWeightRowU16 } from "./archive/quantizeSkinWeightRowU16";
import { quantizeSkinWeightsU16 } from "./archive/quantizeSkinWeightsU16";
import { viewPreparedMesh } from "./archive/viewPreparedMesh";
import { buildHumanSkinCorrectives } from "./buildHumanSkinCorrectives";
import { compactHumanSkin } from "./compactHumanSkin";
import { compactHumanSkinTargets } from "./compactHumanSkinTargets";
import { copyHumanSkinSurface } from "./copyHumanSkinSurface";
import { createHumanHarmonicProfile } from "./createHumanHarmonicProfile";
import { deriveHumanJawRig } from "./deriveHumanJawRig";
import { deriveHumanSkinSkeleton } from "./deriveHumanSkinSkeleton";
import { deriveHumanTongueRig } from "./deriveHumanTongueRig";
import { deriveHumanVisemeJaws } from "./deriveHumanVisemeJaws";
import { deriveRegisteredHumanJaw } from "./deriveRegisteredHumanJaw";
import { fillHumanMouthLining } from "./fillHumanMouthLining";
import { humanVisemeJoints } from "./humanVisemeJoints";
import { packHumanSkinTop4Weights } from "./packHumanSkinTop4Weights";
import { prepareHumanJawRedistribution } from "./prepareHumanJawRedistribution";
import { prepareHumanJawTargets } from "./prepareHumanJawTargets";
import { prepareHumanLipContact } from "./prepareHumanLipContact";
import { prepareHumanPhysicalVertices } from "./prepareHumanPhysicalVertices";
import { prepareHumanSkinSlotTables } from "./prepareHumanSkinSlotTables";
import { prepareHumanSkinTargetShape } from "./prepareHumanSkinTargetShape";
import { prepareHumanSkinWeightKernel } from "./prepareHumanSkinWeightKernel";
import { prepareHumanSkinWelds } from "./prepareHumanSkinWelds";
import { prepareHumanTongueContacts } from "./prepareHumanTongueContacts";
import { readHumanMouthRimSides } from "./readHumanMouthRimSides";
import { restoreHumanSkin } from "./restoreHumanSkin";
import { smoothHumanSkinWeights } from "./smoothHumanSkinWeights";
import { solveHumanVisemeTongues } from "./solveHumanVisemeTongues";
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
  >,
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  options: IPrepareHumanSkinOptions,
  onRemap?: (rawToRetained: Int32Array | null) => void,
): IAutoMovieHumanPreparedSkin {
  const revision: string = options.revision ?? "default";
  const skeletonId: string = options.skeletonId ?? "human-realistic";
  const method: "linear" | "dual-quaternion" =
    options.method ?? (options.bodyRig === true ? "linear" : "dual-quaternion");
  const includeCorrectives: boolean =
    options.bodyRig !== true && options.correctives !== false;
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
      )
    : deriveRegisteredHumanJaw(options.mouth, options.jaw);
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
  const rig: IHumanDerivedSkinRig = deriveHumanSkinSkeleton(
    frames,
    jaw,
    skeletonId,
    options.leftFrames,
  );
  const resolveRest: ReturnType<typeof AutoMovieCoreKinematics.prepareResolvePose> = AutoMovieCoreKinematics.prepareResolvePose(
    rig.skeleton,
    rig.jointAxes,
    rig.restFrames,
  );
  const restBones: readonly IAutoMovieResolvedBone[] = resolveRest({
    skeleton: skeletonId,
    root: null,
    joints: [],
  });
  // The tongue's helpers ride the jaw, as MetaHuman's tongue joints ride
  // FACIAL_C_TeethLower.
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
  );
  const body: IHumanBodyRig | undefined = options.bodyRig
    ? deriveHumanBodyRig({
        bones: rig.skeleton.bones,
        restBones,
        jointAxes: rig.jointAxes,
        restFrames: rig.restFrames,
        positions: source.positions,
        indices: source.indices,
      })
    : undefined;
  // The lids' helpers join once the skin shows where the lids meet.
  const helpers: IAutoMovieHelperBone[] = [
    ...(rig.skeleton.helpers ?? []),
    ...tongue.helpers,
    ...(body?.helpers ?? []),
  ];
  lap("skeleton");

  // Body helper rays above read only indexed triangles. All following
  // fields address the vertices of the surviving surface.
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

  const tWeightSetup: number =
    emitSubStage === undefined ? 0 : performance.now();
  // The evaluator still assigns roll weights. Keep those slots last so
  // their families can absorb them without moving the other bindings.
  const palette: AutoMovieSkinJoint[] = [
    ...rig.skeleton.bones.map((bone: IAutoMovieBone): AutoMovieSkinJoint => bone.bone),
    ...(body?.helpers ?? []).map(
      (helper: IAutoMovieHelperBone): AutoMovieSkinJoint => helper.bone,
    ),
  ];
  const sharedPalette: number = palette.length;
  for (const helper of rig.rollHelpers) palette.push(helper.name);
  const paletteIndex: Map<AutoMovieSkinJoint, number> = new Map(
    palette.map(
      (j: AutoMovieSkinJoint, i: number): [AutoMovieSkinJoint, number] => [
        j,
        i,
      ],
    ),
  );

  let boneIndices: number[] = new Array<number>(vertexCount * 4);
  let weights: number[] = new Array<number>(vertexCount * 4);
  let stride: 4 | 8 = 4;
  const ownerMaxDiscard: Float64Array = new Float64Array(ownerCount);
  const ownerSumDiscard: Float64Array = new Float64Array(ownerCount);
  const ownerVertCount: Int32Array = new Int32Array(ownerCount);

  // Evaluate shape-invariant weights directly into packed arrays with zero
  // per-vertex maps, tuples or owner string scans.
  const weightKernel: IHumanSkinWeightKernel = prepareHumanSkinWeightKernel(
    rig,
    mouth,
  );
  const slotTables: IHumanSkinSlotTables = prepareHumanSkinSlotTables(
    palette,
    paletteIndex,
    "hips",
  );
  const ownerCodes: Int32Array = new Int32Array(ownerCount);
  for (let oi: number = 0; oi < ownerCount; ++oi)
    ownerCodes[oi] = weightKernel.classifyOwner(mesh.owners[oi]!);
  const canonicalCount: number = weightKernel.canonicalJoints.length;
  const directSlot: Int32Array = new Int32Array(canonicalCount);
  const reflectedSlot: Int32Array = new Int32Array(canonicalCount);
  for (let i: number = 0; i < canonicalCount; ++i) {
    const joint: AutoMovieSkinJoint = weightKernel.canonicalJoints[i]!;
    directSlot[i] = paletteIndex.get(joint)!;
    reflectedSlot[i] = paletteIndex.get(swapSkinJointSide(joint))!;
  }
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "weights",
      subStage: "kernelSetup",
      milliseconds: performance.now() - tWeightSetup,
      counts: {
        owners: ownerCount,
        canonicalJoints: canonicalCount,
        paletteJoints: palette.length,
      },
    });
  }
  const tWeightEval: number = emitSubStage === undefined
    ? 0
    : performance.now();
  const accumulated: Float64Array = new Float64Array(palette.length);
  const touched: Int32Array = new Int32Array(palette.length);
  const entrySlots: Int32Array = new Int32Array(palette.length);
  const entryWeights: Float64Array = new Float64Array(palette.length);
  for (let v: number = 0; v < vertexCount; ++v) {
    const pOff: number = 3 * v;
    const oi: number = mesh.coordinates[pOff]!;
    const usedCount: number = weightKernel.evaluateIntoSlots(
      ownerCodes[oi]!,
      mesh.positions[pOff]!,
      mesh.positions[pOff + 1]!,
      mesh.positions[pOff + 2]!,
      directSlot,
      reflectedSlot,
      accumulated,
      touched,
    );
    const discardedMass: number = packHumanSkinTop4Weights(
      accumulated,
      touched,
      usedCount,
      slotTables,
      entrySlots,
      entryWeights,
      boneIndices,
      weights,
      v * 4,
    );
    if (discardedMass > ownerMaxDiscard[oi]!)
      ownerMaxDiscard[oi] = discardedMass;
    ownerSumDiscard[oi] = ownerSumDiscard[oi]! + discardedMass;
    ownerVertCount[oi] = ownerVertCount[oi]! + 1;
  }
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "weights",
      subStage: "evaluateAndPack",
      milliseconds: performance.now() - tWeightEval,
      counts: {
        vertices: vertexCount,
      },
    });
  }
  lap("weights");

  // Smooth body weights on a 10-micrometre grid. Opposite lip rims can
  // share one of those cells when the mouth closes. Use the engine's
  // nanometre topology for physical aliases, jaw weights and facial motion
  // to keep the two sides of the fissure independent.
  const tWeld: number = emitSubStage === undefined ? 0 : performance.now();
  const { micro, nano, groups } = prepareHumanSkinWelds(mesh.positions);
  // Sum each group's weights per palette joint, in vertex then slot order, into
  // one reused accumulator; `touched` keeps first-touch order.
  const weldedBones: number[] = [0, 0, 0, 0];
  const weldedWeights: number[] = [0, 0, 0, 0];
  let weldedGroups: number = 0;
  let weldedVertices: number = 0;
  for (const group of groups) {
    if (emitSubStage !== undefined) {
      ++weldedGroups;
      weldedVertices += group.length;
    }
    let touchedCount: number = 0;
    for (const vi of group) {
      const off: number = vi * 4;
      for (let k: number = 0; k < 4; ++k) {
        const w: number = weights[off + k]!;
        if (w > 0) {
          const j: number = boneIndices[off + k]!;
          if (accumulated[j] === 0) touched[touchedCount++] = j;
          accumulated[j] = accumulated[j]! + w;
        }
      }
    }
    packHumanSkinTop4Weights(
      accumulated,
      touched,
      touchedCount,
      slotTables,
      entrySlots,
      entryWeights,
      weldedBones,
      weldedWeights,
      0,
    );
    const j0: number = weldedBones[0]!;
    const j1: number = weldedBones[1]!;
    const j2: number = weldedBones[2]!;
    const j3: number = weldedBones[3]!;
    const w0: number = weldedWeights[0]!;
    const w1: number = weldedWeights[1]!;
    const w2: number = weldedWeights[2]!;
    const w3: number = weldedWeights[3]!;
    for (const vi of group) {
      const off: number = vi * 4;
      boneIndices[off] = j0;
      boneIndices[off + 1] = j1;
      boneIndices[off + 2] = j2;
      boneIndices[off + 3] = j3;
      weights[off] = w0;
      weights[off + 1] = w1;
      weights[off + 2] = w2;
      weights[off + 3] = w3;
    }
  }
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "weld",
      subStage: "coincidentGroups",
      milliseconds: performance.now() - tWeld,
      counts: {
        vertices: vertexCount,
        weldedGroups,
        weldedVertices,
      },
    });
  }
  lap("weld");

  // Geodesic mesh-graph harmonic smoothing across sewn collars (trunk<->root.arm<->arm,
  // trunk<->band.leg<->leg, hand<->finger.*, knee, elbow) with Dirichlet locks on rigid
  // appendages and the lining, which the lining's fill sets.
  const transferred: boolean[] | undefined = body === undefined
    ? undefined
    : humanBodyTransferColumns(palette);
  smoothHumanSkinWeights({
    transferred,
    vertexCount,
    positions: mesh.positions,
    indices: mesh.indices,
    coordinates: mesh.coordinates,
    owners: mesh.owners,
    coincident: micro,
    jointCount: palette.length,
    boneIndices,
    weights,
    pelvisOriginMetres: rig.jointPositions.get("hips")!,
    kept: HUMAN_MOUTH_LINING_OWNERS,
  });
  lap("smoothing");

  // The registered surface uses the same rest normals as the drawn skin.
  const { positions, indices }: IAutoMovieConstructionRealization.IMesh = mesh;
  const normals: number[] = computeSmoothNormals(positions, indices);
  lap("normals");

  if (body !== undefined) {
    const denseRowsCsr: IHumanBodyWeightDenseRows =
      createHumanBodyWeightDenseRows(vertexCount);
    const binding: IHumanBodyWeightBinding = {
      positions,
      normals,
      indices,
      jointPositions: rig.jointPositions,
      coincident: micro,
      palette,
      paletteIndex,
      boneIndices,
      weights,
      denseRowsCsr,
    };
    transferHumanBodyWeights(binding, transferred, emitSubStage);
    lap("bodyTransfer");
    const tBodyWeights: number =
      emitSubStage === undefined ? 0 : performance.now();
    stride = 8;
    const outBoneIndices: number[] = new Array<number>(vertexCount * stride);
    const outWeights: number[] = new Array<number>(vertexCount * stride);
    shareHumanBodySkinWeights({
      ...binding,
      share: body.share,
      prepareSlotShare: body.prepareSlotShare,
      slots: stride,
      outBoneIndices,
      outWeights,
    });
    boneIndices = outBoneIndices;
    weights = outWeights;
    palette.length = sharedPalette;
    if (emitSubStage !== undefined) {
      emitSubStage({
        stage: "bodyWeights",
        subStage: "shareHelpers",
        milliseconds: performance.now() - tBodyWeights,
        counts: {
          vertices: vertexCount,
          stride,
          paletteJoints: sharedPalette,
        },
      });
    }
    lap("bodyWeights");
  }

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
    coordinates: mesh.coordinates,
    owners: mesh.owners,
    palette,
    boneIndices,
    weights,
    rimSides,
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

  // Each eye's lids turn about its globe, as MetaHuman's eyelid joints do,
  // and take MPFB2's orbicularis shares of the head weight.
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
          head: restBones.find((b: IAutoMovieResolvedBone): boolean => b.bone === "head")!
            .worldRotation,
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
  // correctives, lid/jaw/viseme targets and self-contact so every inverse-
  // skinned target matches runtime skinning bit for bit.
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

  // Each body driver example keeps only as much of its helper articulation as
  // leaves the bound rest skin unfolded, before any stage poses the drivers.
  const tDrivers: number = emitSubStage === undefined ? 0 : performance.now();
  const drivers: IAutoMovieHelperDriver[] | undefined =
    body === undefined
      ? undefined
      : boundHumanBodyDrivers({
          mesh: {
            positions,
            normals,
            uvs: null,
            indices,
            skin: {
              joints: palette,
              rollHelpers: [],
              boneIndices,
              weights,
              method,
              ...(stride === 8 ? { influences: 8 as const } : {}),
            },
          },
          restBones,
          helpers: skeletonHelpers,
          jointAxes: rig.jointAxes,
          drivers: body.drivers,
        });
  if (emitSubStage !== undefined && body !== undefined && drivers !== undefined) {
    let examples: number = 0;
    let bounded: number = 0;
    body.drivers.forEach((driver: IAutoMovieHelperDriver, i: number): void => {
      examples += driver.poses.length;
      driver.poses.forEach(
        (example: IAutoMovieHelperDriverPose, k: number): void => {
          if (drivers[i]!.poses[k] !== example) ++bounded;
        },
      );
    });
    emitSubStage({
      stage: "physical",
      subStage: "boundDrivers",
      milliseconds: performance.now() - tDrivers,
      counts: { drivers: drivers.length, examples, bounded },
    });
  }
  const skeleton: IAutoMovieSkeleton = {
    ...rig.skeleton,
    helpers: skeletonHelpers,
    ...(drivers === undefined ? {} : { drivers }),
  };

  const physicalVertices: IAutoMovieMeshPhysicalVertices | undefined =
    prepareHumanPhysicalVertices(nano);
  const discardedWeightStats: Record<
    string,
    IAutoMovieHumanSkinDiscardSummary
  > = {};
  for (let oi: number = 0; oi < ownerCount; ++oi) {
    const n: number = ownerVertCount[oi]!;
    if (n === 0) continue;
    discardedWeightStats[mesh.owners[oi]!] = {
      max: ownerMaxDiscard[oi]!,
      mean: ownerSumDiscard[oi]! / n,
      vertexCount: n,
    };
  }
  lap("physical");

  const targets: IAutoMovieMeshMorphTarget[] = includeCorrectives
    ? buildHumanSkinCorrectives(positions, rig, {
        joints: palette,
        boneIndices,
        weights,
      })
    : [];
  if (includeCorrectives) lap("correctives");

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
          follow: AutoMovieCoreKinematics.prepareResolveHelperFollow(
            skeleton,
            rig.jointAxes,
            rig.restFrames,
          ),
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
      rollHelpers: body === undefined ? rig.rollHelpers : [],
      boneIndices,
      weights,
      method,
      ...(stride === 8 ? { influences: 8 as const } : {}),
    },
  };

  // The projector bakes pure flexion without morph weights. It needs the
  // final jaw binding, but neither the expression targets nor mouth meshes.
  function prepareContact(): IHumanImplicitContact {
    const observe: ((part: string) => void) | undefined =
      options.onContactProgress;
    return prepareHumanImplicitContact({
      mesh: boundMesh,
      onProgress:
        observe === undefined
          ? undefined
          : (part: string): void => {
              const start: number = performance.now();
              observe(part);
              clock += performance.now() - start;
            },
      skeleton,
      restBones,
      jointAxes: rig.jointAxes,
      restFrames: rig.restFrames,
      coordinates: mesh.coordinates,
      owners: mesh.owners,
      lining: HUMAN_MOUTH_LINING_OWNERS,
    });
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
      lipContact,
      mouth,
      followers,
      shape,
      onSubStage: emitSubStage,
      harmonicProfile: mouthHarmonicProfile,
    });
  targets.push(...face, ...lidTargets, ...articulation);
  const expressionJoints: IAutoMovieExpressionJoint[] = jaw.channels.map(
    (channel: IHumanJawRig.IChannel): IAutoMovieExpressionJoint => ({
      channel: channel.channel,
      joint: "jaw",
      flexion: channel.flexion,
      abduction: channel.abduction,
      twist: channel.twist,
    }),
  );
  expressionJoints.push(
    ...tongue.expressionJoints,
    ...(lids?.expressionJoints ?? []),
  );
  lap("faceUnits");

  // The upper teeth and gum follow the skull. The lower arch follows the
  // jaw, and the tongue blends the jaw with its own helpers. A jaw channel
  // slides the lower pieces by the motion left after the joint turn.
  const tMouthPieces: number =
    emitSubStage === undefined ? 0 : performance.now();
  const slides: IMouthSlide[] = [...jaw.channels, ...visemeJaws]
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
      // A wave one thickness long keeps half its amplitude, as on the body.
      // See docs/sources/posed-surface-strain.md#body-length-scale.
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
        bone === "jaw" ? slides : [],
        binding,
      ),
    };
  });
  // The lining, the band behind the rim and the oral sac, is mucosa: its
  // vertices tint the skin material and every other vertex stays white.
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
        slides: slides.length,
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
    // The gaze turns the eyes over MetaHuman's ranges.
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
        baseColor: { r: 0.85, g: 0.72, b: 0.64, a: 1, hex: null },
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
      ...(mouthMeshes.length === 0 ? [] : MOUTH_MATERIALS),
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
    discardedWeightStats,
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
  let tongueStrain: AutoMovieCoreImplicitSkinning.IMeshContact | undefined;
  if (
    tongueRest !== undefined &&
    tongueMesh !== undefined &&
    tongueMesh.skin?.strain !== undefined &&
    mesh.owners.includes("mouth.sac")
  ) {
    const tTongueContacts: number =
      emitSubStage === undefined ? 0 : performance.now();
    tongueStrain = AutoMovieCoreImplicitSkinning.prepareMeshContact(
      viewPreparedMesh(tongueMesh),
      restBones,
      skeleton.helpers,
      rig.jointAxes,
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

/**
 * Vertex tint that turns the skin material into oral mucosa, linear RGB.
 *
 * Own: chosen by eye so the tinted skin reads as the red-pink of the lining.
 */
const MUCOSA_TINT: readonly [number, number, number] = [0.78, 0.42, 0.45];

/**
 * Enamel, gingiva and tongue materials of the mouth parts.
 *
 * Own: base colours and roughness chosen by eye toward a glossy near-white
 * enamel, a coral gum and a wet red-pink tongue; none is a measured
 * reflectance.
 */
const MOUTH_MATERIALS: IAutoMovieModel["materials"] = [
  {
    id: "human.enamel",
    name: "human.enamel",
    baseColor: { r: 0.92, g: 0.9, b: 0.84, a: 1, hex: null },
    metallic: 0,
    roughness: 0.25,
    emissive: null,
    opacity: 1,
    baseColorTexture: null,
    doubleSided: false,
  },
  {
    id: "human.gingiva",
    name: "human.gingiva",
    baseColor: { r: 0.78, g: 0.42, b: 0.44, a: 1, hex: null },
    metallic: 0,
    roughness: 0.4,
    emissive: null,
    opacity: 1,
    baseColorTexture: null,
    doubleSided: false,
  },
  {
    id: "human.tongue",
    name: "human.tongue",
    baseColor: { r: 0.74, g: 0.38, b: 0.4, a: 1, hex: null },
    metallic: 0,
    roughness: 0.35,
    emissive: null,
    opacity: 1,
    baseColorTexture: null,
    doubleSided: false,
  },
];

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
  const joints: AutoMovieSkinJoint[] = [bone];
  const jointIndex: Map<AutoMovieSkinJoint, number> = new Map([[bone, 0]]);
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
      truncateAndNormalizeWeights(tongue.weigh(point), bone, swapSkinJointSide);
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
      // One screening length across the tongue, including its jaw share.
      // See docs/sources/tongue-polar-interpolation.md.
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
