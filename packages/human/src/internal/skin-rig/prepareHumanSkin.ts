import {
  AutoMovieGeometryImplicitSkinning,
  AutoMovieGeometryKinematicsOperations,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSkinPreparationStageName,
  AutoMovieQuaternionTuple,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieBone,
  IAutoMovieColor,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieConstructionRealization,
  IAutoMovieHelperBone,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieHumanPreparedSkinMouthPart,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSkinPreparationStage,
  IAutoMovieHumanSkinWeightBinding,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { deriveHumanBodyRig } from "../body-rig/deriveHumanBodyRig";
import type { IHumanBodySkin } from "../body-weights/IHumanBodySkin";
import type { IHumanBodySkinInput } from "../body-weights/IHumanBodySkinInput";
import { bindHumanBodySkin } from "../body-weights/bindHumanBodySkin";
import { HUMAN_EYE_TURN } from "../eye-rig/HUMAN_EYE_TURN";
import { prepareHumanCalfTargets } from "../muscle-bellies/prepareHumanCalfTargets";
import type { IHumanImplicitContact } from "../self-contact/IHumanImplicitContact";
import { prepareHumanImplicitContact } from "../self-contact/prepareHumanImplicitContact";
import { HUMAN_IRIS_PALETTE } from "../skin-appearance/HUMAN_IRIS_PALETTE";
import { HUMAN_MOUTH_MATERIALS } from "../skin-appearance/HUMAN_MOUTH_MATERIALS";
import { paintHumanIris } from "../skin-appearance/paintHumanIris";
import { HUMAN_MOUTH_LINING_OWNERS } from "./HUMAN_MOUTH_LINING_OWNERS";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import type { IHumanFaceSkin } from "./IHumanFaceSkin";
import type { IHumanFaceSkinInput } from "./IHumanFaceSkinInput";
import type { IHumanJawRig } from "./IHumanJawRig";
import type { IHumanSkinStageObserver } from "./IHumanSkinStageObserver";
import type { IHumanSkinSubStageProfile } from "./IHumanSkinSubStageProfile";
import type { IHumanStageKeeper } from "./IHumanStageKeeper";
import type { IHumanTongueBinding } from "./IHumanTongueBinding";
import type { IHumanTongueRest } from "./IHumanTongueRest";
import type { IHumanTongueRig } from "./IHumanTongueRig";
import type { IPrepareHumanSkinOptions } from "./IPrepareHumanSkinOptions";
import type { IRegisteredHumanConstruction } from "./IRegisteredHumanConstruction";
import type { IRegisteredHumanSkinRig } from "./IRegisteredHumanSkinRig";
import { alignHumanSkinJoints } from "./alignHumanSkinJoints";
import { anchorHumanSkinRows } from "./anchorHumanSkinRows";
import { quantizeSkinWeightsU16 } from "./archive/quantizeSkinWeightsU16";
import { viewPreparedMesh } from "./archive/viewPreparedMesh";
import { compactHumanSkin } from "./compactHumanSkin";
import { compactHumanSkinTargets } from "./compactHumanSkinTargets";
import { copyHumanSkinSurface } from "./copyHumanSkinSurface";
import { deriveHumanSkinSkeleton } from "./deriveHumanSkinSkeleton";
import { deriveHumanTongueRig } from "./deriveHumanTongueRig";
import { placeHumanJaw } from "./placeHumanJaw";
import { prepareHumanFaceSkin } from "./prepareHumanFaceSkin";
import { prepareHumanNasalVisibility } from "./prepareHumanNasalVisibility";
import { prepareHumanSkinWelds } from "./prepareHumanSkinWelds";
import { prepareHumanTongueContacts } from "./prepareHumanTongueContacts";
import { restoreHumanSkin } from "./restoreHumanSkin";
import { splitHumanMouthLining } from "./splitHumanMouthLining";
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
  const skeletonId: string = registered?.skeleton.id ??
    options.skeletonId ??
    "human-realistic";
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

  const eye: IAutoMovieHumanSegmentFrame | undefined = frames.get("eye");
  if (eye === undefined)
    throw new Error('prepareHumanSkin: missing segment frame "eye".');
  const leftEye: IAutoMovieHumanSegmentFrame | undefined = options.leftFrames?.get(
    "eye",
  );
  if (options.leftFrames !== undefined && leftEye === undefined)
    throw new Error('prepareHumanSkin: missing left segment frame "eye".');
  const pivot: AutoMovieVector3Tuple | undefined = registered?.jointPositions.get(
    "jaw",
  );
  if (registered && !pivot) throw new Error("Missing native jaw pivot.");
  const jawNotes: IAutoMovieConstructionDiagnostic[] = [];
  const jaw: IHumanJawRig = placeHumanJaw(
    options.mouth,
    eye.origin,
    leftEye?.origin,
    options.jaw,
    pivot,
    jawNotes,
  );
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
    frames,
    jaw,
    skeletonId,
    options.leftFrames,
    registered,
  );
  const rig: IHumanDerivedSkinRig = registered === undefined
    ? native
    : alignHumanSkinJoints(native, registered);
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

  const keep: IHumanStageKeeper = options.keep ??
    (<I, O>(
    _: string,
    run: (input: I) => O,
    input: I,
  ): O => run(input));
  const observer: IHumanSkinStageObserver = { lap, onSubStage: emitSubStage };
  const { boneIndices: bodySlots, weights: bodyWeights, borrowed, unbound, correctives }: IHumanBodySkin = keep(
    "body",
    (input: IHumanBodySkinInput): IHumanBodySkin => bindHumanBodySkin(input, observer),
    {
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
      restBones,
      registered: registered !== undefined,
    },
  );
  splitHumanMouthLining({
    positions,
    coordinates: mesh.coordinates,
    owners: mesh.owners,
    mouth,
    head: paletteIndex.get("head")!,
    jaw: paletteIndex.get("jaw")!,
    boneIndices: bodySlots,
    weights: bodyWeights,
  });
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
      mesh: { ...mesh, colors: Array.from(paintHumanIris(mesh.positions, HUMAN_IRIS_PALETTE.brown, options.eyeGlobe)) },
    };
  });
  lap("eyes");

  const {
    palette: joints, boneIndices, weights, skeleton, physicalVertices, targets: faceTargets,
    expressionJoints, visemeJoints, visemeJaws, notes: faceNotes,
  }: IHumanFaceSkin = keep(
    "face",
    (input: IHumanFaceSkinInput): IHumanFaceSkin =>
      prepareHumanFaceSkin(input, observer),
    {
      mesh: {
        positions,
        indices,
        coordinates: mesh.coordinates,
        owners: mesh.owners,
      },
      normals,
      micro,
      nano,
      palette,
      boneIndices: bodySlots,
      weights: bodyWeights,
      method,
      rig,
      helpers,
      restBones,
      correctives,
      eyeMeshes,
      jaw,
      jawFrame,
      mouth,
      faceLandmarks: options.faceLandmarks,
      lidMargins: options.lidMargins,
    },
  );
  const boundMesh: IAutoMovieMesh = {
    positions,
    normals,
    uvs: null,
    indices,
    ...(physicalVertices === undefined ? {} : { physicalVertices }),
    skin: {
      joints,
      boneIndices,
      weights,
      method,
      influences: 8,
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
    return keep("contact", run, input);
  }
  const targets: IAutoMovieMeshMorphTarget[] = [
    ...faceTargets,
    ...prepareHumanCalfTargets({
      positions,
      normals,
      indices,
      jointPositions: rig.jointPositions,
    }),
  ];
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

  // The contacts of the tongue add to the notes after `data` holds them.
  const notes: IAutoMovieConstructionDiagnostic[] = [
    ...options.diagnostics ?? [],
    ...jawNotes,
    ...faceNotes,
    ...borrowed.length === 0 ? [] : [{
      node: "skin",
      contract: "a weight reaches a vertex along the skin",
      detail: `${borrowed.length} vertices of the body, the first of them vertex ${borrowed[0]}, lie on a piece of skin that takes no weight from the body. Each is drawn with the joints of the nearest vertex that has some.`,
    }],
    ...unbound.map((vertex: number): IAutoMovieConstructionDiagnostic => ({
      node: "skin",
      contract: "a vertex follows a joint",
      detail: `Vertex ${vertex} of the body has no weight of any joint. It is drawn with the hips, so the skin tears where a limb moves away from it.`,
    })),
  ];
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
    constructionDiagnostics: notes,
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
      notes,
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

/** Colour of the prepared skin before a wearer's pigment, linear RGB. ESTIMATE. */
const SKIN_BASE: IAutoMovieColor = {
  r: 0.85,
  g: 0.72,
  b: 0.64,
  a: 1,
  hex: null,
};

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
