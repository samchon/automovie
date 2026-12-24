import {
  AutoMovieGeometryPrimitiveMeshingOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSkinPreparationStageName,
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieColor,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieHumanPreparedSkinMouthPart,
  IAutoMovieHumanSkinPreparationStage,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { deriveHumanBodyRig } from "../body-rig/deriveHumanBodyRig";
import type { IHumanBodySkin } from "../skin-weights/IHumanBodySkin";
import type { IHumanBodySkinInput } from "../skin-weights/IHumanBodySkinInput";
import { bindHumanBodySkin } from "../skin-weights/bindHumanBodySkin";
import { humanGazeJoints } from "../eye-rig/humanGazeJoints";
import { prepareHumanCalfTargets } from "../muscle-bellies/prepareHumanCalfTargets";
import type { IHumanImplicitContact } from "../self-contact/IHumanImplicitContact";
import { prepareHumanImplicitContact } from "../self-contact/prepareHumanImplicitContact";
import { HUMAN_MOUTH_MATERIALS } from "../skin-appearance/HUMAN_MOUTH_MATERIALS";
import { HUMAN_USUAL_PIGMENTS } from "../skin-appearance/HUMAN_USUAL_PIGMENTS";
import { humanSkinReflectance } from "../skin-appearance/humanSkinReflectance";
import { paintHumanIris } from "../skin-appearance/paintHumanIris";
import { resolveHumanEye } from "../skin-appearance/resolveHumanEye";
import type { IHumanBone } from "./IHumanBone";
import type { IHumanChannelMotion } from "./IHumanChannelMotion";
import type { IHumanSkinWeightBinding } from "./IHumanSkinWeightBinding";
import type { IRegisteredHumanConstruction } from "./IRegisteredHumanConstruction";
import { admitHumanSkinRows } from "./admitHumanSkinRows";
import { alignHumanSkinJoints } from "./alignHumanSkinJoints";
import { HUMAN_MOUTH_LINING_OWNERS } from "./HUMAN_MOUTH_LINING_OWNERS";
import { HUMAN_SKIN_ACCURACY } from "./HUMAN_SKIN_ACCURACY";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import type { IHumanFaceSkin } from "./IHumanFaceSkin";
import type { IHumanFaceSkinInput } from "./IHumanFaceSkinInput";
import type { IHumanHelper } from "./IHumanHelper";
import type { IHumanJawRig } from "./IHumanJawRig";
import type { IHumanSkinChainRig } from "./IHumanSkinChainRig";
import type { IHumanSkinPiece } from "./IHumanSkinPiece";
import type { IHumanSkinStageObserver } from "./IHumanSkinStageObserver";
import type { IHumanSkinSubStageProfile } from "./IHumanSkinSubStageProfile";
import type { IHumanStageKeeper } from "./IHumanStageKeeper";
import type { IPrepareHumanSkinOptions } from "./IPrepareHumanSkinOptions";
import type { IRegisteredHumanSkinRig } from "./IRegisteredHumanSkinRig";
import { holdHumanSkinRows } from "./holdHumanSkinRows";
import { quantizeSkinWeightsU16 } from "./archive/quantizeSkinWeightsU16";
import { compactHumanSkin } from "./compactHumanSkin";
import { deriveHumanJawRig } from "./deriveHumanJawRig";
import { deriveHumanSkinSkeleton } from "./deriveHumanSkinSkeleton";
import { leastHumanShift } from "./leastHumanShift";
import { placeHumanBones } from "./placeHumanBones";
import { prepareHumanFaceSkin } from "./prepareHumanFaceSkin";
import { prepareHumanSkinPoser } from "./prepareHumanSkinPoser";
import { restoreHumanSkin } from "./restoreHumanSkin";
import { splitHumanMouthLining } from "./splitHumanMouthLining";
import { stateHumanSkinChains } from "./stateHumanSkinChains";
import { truncateAndNormalizeWeights } from "./truncateAndNormalizeWeights";
import { trimHumanSkin } from "./trimHumanSkin";

/**
 * Prepare an immutable skinned realistic Human from a registered neutral skin
 * and the rig of its skeleton.
 *
 * Every part beside the skin of the body is a record of its surface, the link that carries it, its
 * material and the chain it bends with, and one loop binds them all.
 *
 * Every per-vertex table is a flat typed or number array indexed by vertex,
 * owner or palette joint; objects are built only where an API returns one.
 * Each stage's wall-clock time is recorded in `stages`.
 * The internal row observer sees the final raw-to-retained map, or null
 * when all source rows survive. Its own work is excluded from stage time.
 * The pivot observer sees which pivot of the rig each influence of the skin
 * follows, or -1 (`IHumanBodySkin.pivots`).
 */
export function prepareHumanSkin(
  construction: IRegisteredHumanConstruction | IRegisteredHumanConstruction.IPacked,
  registered: IRegisteredHumanSkinRig,
  onRemap?: (rawToRetained: Int32Array | null) => void,
  onPivots?: (pivots: Int16Array) => void,
): IAutoMovieHumanPreparedSkin {
  const { mesh: source, options } = construction;
  const revision: string = options.revision ?? "default";
  const accuracy: number = options.accuracy ?? HUMAN_SKIN_ACCURACY;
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

  const pivot: AutoMovieVector3Tuple | undefined = registered.jointPositions.get("jaw");
  if (!pivot) throw new Error("The registered skin has no jaw.");
  const jawNotes: IAutoMovieConstructionDiagnostic[] = [];
  const mouth: IPrepareHumanSkinOptions["mouth"] = options.mouth;
  const jaw: IHumanJawRig = deriveHumanJawRig(mouth, options.jaw, pivot, jawNotes);
  const rig: IHumanDerivedSkinRig = alignHumanSkinJoints(
    deriveHumanSkinSkeleton(registered, construction, jaw, options.eyeTurn), registered,
  );
  const restBones: readonly IAutoMovieResolvedBone[] = placeHumanBones(rig.skeleton.bones);
  const jawRest: IAutoMovieResolvedBone = restBones.find(
    (b: IAutoMovieResolvedBone): boolean => b.bone === "jaw",
  )!;
  const jawFrame: IHumanFaceSkinInput["jawFrame"] = {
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
  const pieceNotes: IAutoMovieConstructionDiagnostic[] = [];
  const chains: ReadonlyMap<string, IHumanSkinChainRig> = stateHumanSkinChains({
    mouth,
    gains: options.gains,
    chains: options.chains,
    jaw: jawFrame,
    bones: rig.skeleton.bones,
    notes: pieceNotes,
  });
  const chainRigs: readonly IHumanSkinChainRig[] = [...chains.values()];
  const gaze: readonly IHumanChannelMotion[] = humanGazeJoints(options.eyeTurn);
  const body: IHumanHelper[] = deriveHumanBodyRig(restBones);
  // The lids' helpers join once the skin shows where the lids meet.
  const helpers: IHumanHelper[] = [...chainRigs.flatMap((chain) => chain.helpers), ...body];
  lap("skeleton");

  // All following fields address the vertices of the surviving surface.
  const mesh: ReturnType<typeof trimHumanSkin> = trimHumanSkin(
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
  lap("coordinates");

  const palette: string[] = [
    ...rig.skeleton.bones.map((bone: IHumanBone): string => bone.bone),
    ...body.map(
      (helper: IHumanHelper): string => helper.bone,
    ),
  ];
  const paletteIndex: Map<string, number> = new Map(
    palette.map(
      (j: string, i: number): [string, number] => [
        j,
        i,
      ],
    ),
  );

  // A registered surface shares indices across its seams, so two of its rows at
  // one place are the two sides of a closed fissure and stay two.
  const coincident: Int32Array = Int32Array.from({ length: vertexCount }, (_, i: number): number => i);
  const { held, plates }: ReturnType<typeof holdHumanSkinRows> = holdHumanSkinRows({
    owners: mesh.owners,
    coordinates: mesh.coordinates,
    coincident,
    head: paletteIndex.get("head")!,
  });
  lap("weights");

  // The registered surface uses the same rest normals as the drawn skin.
  const { positions, indices }: IAutoMovieConstructionRealization.IMesh = mesh;
  const normals: number[] = smoothNormals(positions, indices);
  lap("normals");

  const keep: IHumanStageKeeper = options.keep ?? (<I, O>(_: string, run: (input: I) => O, input: I): O => run(input));
  const observer: IHumanSkinStageObserver = { lap, onSubStage: emitSubStage };
  const { boneIndices: bodySlots, weights: bodyWeights, pivots, borrowed, correctives }: IHumanBodySkin = keep(
    "body",
    (input: IHumanBodySkinInput): IHumanBodySkin => bindHumanBodySkin(input, observer),
    {
      positions,
      indices,
      coincident,
      palette,
      jointPositions: rig.jointPositions,
      bones: rig.skeleton.bones,
      jointAxes: rig.jointAxes,
      restFrames: rig.restFrames,
      restBones,
      helpers: body,
      // The jaw is weighed with the face, and an eye moves its own globe.
      given: new Map([["jaw", "head"], ["leftEye", "head"], ["rightEye", "head"]]),
      ends: new Map([
        ["jaw", [{ x: mouth.menton[0] / 1000, y: mouth.menton[1] / 1000, z: 0 }]],
      ]),
      pivots: registered.pivots,
      held,
      plates,
    },
  );
  onPivots?.(pivots);
  admitHumanSkinRows({
    positions, joints: palette.length, boneIndices: bodySlots, weights: bodyWeights,
    owners: mesh.owners, coordinates: mesh.coordinates,
  });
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
  ).map((piece): IAutoMovieHumanPreparedSkinEye => {
    const { name, joint, iris } = piece;
    const mesh: IAutoMovieMesh = rigidMesh(piece, rig.jointPositions.get(joint)!);
    return {
      bone: joint,
      name,
      mesh: iris
        ? { ...mesh, colors: Array.from(paintHumanIris(mesh.positions, resolveHumanEye({ iris: "brown" }, iris.side, 0), iris.globe)) }
        : mesh,
    };
  });
  lap("eyes");

  const {
    palette: joints, boneIndices, weights, rig: skinRig, physicalVertices, targets: faceTargets,
    notes: faceNotes,
  }: IHumanFaceSkin = keep(
    "face",
    (input: IHumanFaceSkinInput): IHumanFaceSkin => prepareHumanFaceSkin(input, observer),
    {
      accuracy,
      mesh: { positions, indices, coordinates: mesh.coordinates, owners: mesh.owners },
      normals,
      coincident,
      palette,
      boneIndices: bodySlots,
      weights: bodyWeights,
      rig,
      helpers,
      correctives,
      eyeMeshes,
      jaw,
      jawFrame,
      mouth,
      faceLandmarks: options.faceLandmarks,
      gains: options.gains,
      gaze,
      chains: chainRigs.map(({ expressionJoints, floor, motions }) => ({ expressionJoints, floor, motions })),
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
      // A place between two bones keeps its distance from their joint at every bend. A sum of
      // matrices would pull it in by the cosine of half the angle: to a quarter in a deep knee bend.
      method: "dual-quaternion",
      influences: 8,
      correctives,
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
      rig: skinRig,
      coordinates: mesh.coordinates,
      owners: mesh.owners,
      lining: HUMAN_MOUTH_LINING_OWNERS,
      accuracy,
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
      accuracy,
    }),
  ];
  lap("faceUnits");

  // A jaw channel slides what the jaw carries by the motion left after the joint
  // turn. A rigid piece takes that as a target, and a chain by its first link.
  const tMouthPieces: number =
    emitSubStage === undefined ? 0 : performance.now();
  const shifts: IJointSlide[] = jaw.channels
    .filter(
      (channel: IHumanJawRig.IMotion): boolean =>
        Math.hypot(...channel.residual) > leastHumanShift(accuracy),
    )
    .map(
      (channel: IHumanJawRig.IMotion): IJointSlide => {
        // The target shifts the rest place by R^-1 r, which the joint's turn
        // R carries to the residual slide r.
        const [x, y, z, w]: AutoMovieQuaternionTuple = channel.rotation;
        return {
          name: channel.channel,
          shift: AutoMovieGeometryVector3.toTuple(AutoMovieGeometryQuaternion.rotateVector(
            { x: -x, y: -y, z: -z, w },
            { x: channel.residual[0], y: channel.residual[1], z: channel.residual[2] },
          )),
        };
      },
    );
  const slides: ReadonlyMap<string, readonly IJointSlide[]> = new Map([["jaw", shifts]]);
  const mouthMeshes: IAutoMovieHumanPreparedSkinMouthPart[] = [
    ...options.mouthPieces ?? [],
    ...options.pieces ?? [],
  ].map((piece: IHumanSkinPiece): IAutoMovieHumanPreparedSkinMouthPart => {
    const { name, joint, material, chain } = piece;
    const bends: IHumanSkinChainRig | undefined = chain === undefined ? undefined : chains.get(chain);
    if (chain !== undefined && !bends) pieceNotes.push({
      node: name,
      contract: "a piece bends with a chain that is stated",
      detail: `No chain ${chain} is stated, so ${name} is rigid on ${joint}.`,
    });
    return {
      bone: joint,
      name,
      material,
      mesh: skinnedMesh(piece, slides.get(joint) ?? [], bends),
    };
  });
  // The lining (`HUMAN_MOUTH_LINING_OWNERS`) is mucosa: its vertices tint the
  // skin material and every other vertex stays white.
  if (emitSubStage !== undefined) {
    let mouthVertices: number = 0;
    let bentVertices: number = 0;
    for (const part of mouthMeshes) {
      const count: number = part.mesh.positions.length / 3;
      mouthVertices += count;
      if (part.mesh.skin?.strain) bentVertices += count;
    }
    emitSubStage({
      stage: "mouth",
      subStage: "skinPieces",
      milliseconds: performance.now() - tMouthPieces,
      counts: {
        pieces: mouthMeshes.length,
        vertices: mouthVertices,
        bentVertices,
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
    rig: skinRig,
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
      ...options.materials ?? [],
    ],
  };

  const notes: IAutoMovieConstructionDiagnostic[] = [
    ...options.diagnostics ?? [],
    ...jawNotes,
    ...pieceNotes,
    ...faceNotes,
    ...borrowed.length === 0 ? [] : [{
      node: "skin",
      contract: "the skin sees a bone from inside the body",
      detail: `${borrowed.length} pieces of the skin see no bone from inside the body, the first of them at vertex ${borrowed[0]}. Each follows the bones nearest to it.`,
    }],
  ];
  const data: Omit<
    IAutoMovieHumanPreparedSkin,
    "coordinate" | "locate" | "instantiate"
  > = {
    revision,
    stages,
    restBones: prepareHumanSkinPoser(skinRig).rest,
    model,
    bodyMesh,
    eyeMeshes,
    mouthMeshes,
    coordinates,
    owners: mesh.owners,
    jaw: jaw.metric,
    tongueMotions: chainRigs.flatMap(({ motions }) => motions),
    mouth,
    constructionDiagnostics: notes,
    pieceDiagnostics: options.pieceDiagnostics ?? {},
  };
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
  // A prepared skin and a decoded one then share the same rest geometry.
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
  const tRestore: number = emitSubStage === undefined ? 0 : performance.now();
  const prepared: IAutoMovieHumanPreparedSkin = restoreHumanSkin(data);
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

/** Colour of the prepared skin before a wearer's pigment, linear RGB. */
const SKIN_BASE: IAutoMovieColor = ((): IAutoMovieColor => {
  const { melanin, eumelaninShare, haemoglobin }: typeof HUMAN_USUAL_PIGMENTS = HUMAN_USUAL_PIGMENTS;
  const [r, g, b]: readonly [number, number, number] = humanSkinReflectance(melanin, eumelaninShare, haemoglobin).rgb;
  return { r, g, b, a: 1, hex: null };
})();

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

/** A channel's slide of what a joint carries, beyond the joint's turn. */
interface IJointSlide {
  /** The channel, which names the target. */
  name: string;

  /** The rest-space shift, metres. */
  shift: number[];
}

/**
 * A piece's rest mesh with smooth normals, skinned to its joint, with a target per
 * slide that shifts every vertex alike, or to the links of its chain, whose first one slides.
 */
function skinnedMesh(
  piece: IHumanSkinPiece,
  shifts: readonly IJointSlide[],
  chain: IHumanSkinChainRig | undefined,
): IAutoMovieMesh {
  const positions: number[] = Array.from(piece.positions);
  const indices: number[] = Array.from(piece.indices);
  const count: number = positions.length / 3;
  const slides: readonly IJointSlide[] = chain ? [] : shifts;
  const seat: string = chain ? chain.helpers[0]!.bone : piece.joint;
  const weigh: ReturnType<IHumanSkinChainRig["weigh"]> | undefined = chain?.weigh(piece);
  const joints: string[] = [seat];
  const jointIndex: Map<string, number> = new Map([[seat, 0]]);
  const boneIndices: number[] = new Array<number>(4 * count).fill(0);
  const weights: number[] = new Array<number>(4 * count).fill(0);
  for (let v: number = 0; v < count; ++v) {
    if (!weigh) {
      weights[4 * v] = 1;
      continue;
    }
    const binding: IHumanSkinWeightBinding = truncateAndNormalizeWeights(weigh(v));
    for (let k: number = 0; k < 4; ++k) {
      const joint: string = binding.joints[k];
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
    chain ? quantizeSkinWeightsU16(weights, 4) : weights;
  return {
    positions,
    normals: smoothNormals(positions, indices),
    uvs: null,
    indices,
    skin: {
      joints, boneIndices, weights: compactWeights, method: "dual-quaternion",
      // One screening length across the part, including the share of its first link. A wave one
      // thickness long keeps half its amplitude, as on the body: the Helmholtz response is
      // 1 / (1 + (k r)^2).
      ...(chain && {
        strain: { maximum: 2, radii: new Array<number>(joints.length).fill(chain.thickness / (2 * Math.PI)) },
      }),
    },
    ...(slides.length === 0
      ? {}
      : {
          targets: slides.map(
            (slide: IJointSlide): IAutoMovieMeshMorphTarget => ({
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

/** A rigid piece's mesh about its bone's rest origin, with smooth normals. */
function rigidMesh(
  piece: Pick<IHumanSkinPiece, "positions" | "indices">,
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
    normals: smoothNormals(local, indices),
    uvs: null,
    indices,
    skin: null,
  };
}

/** Normals of a drawn mesh. A vertex that bounds no area faces up, since a normal needs a length. */
function smoothNormals(positions: ArrayLike<number>, indices: ArrayLike<number>): number[] {
  return AutoMovieGeometryPrimitiveMeshingOperations.vertexNormals(positions, indices, UP);
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
