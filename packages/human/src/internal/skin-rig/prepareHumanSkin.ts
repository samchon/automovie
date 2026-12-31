import {
  AutoMovieGeometryMath,
  AutoMovieGeometryModel,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSkinPreparationStageName,
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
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

import { lineSkinBones } from "../body-correctives/lineSkinBones";
import { prepareBodyTargetPoser } from "../body-correctives/prepareBodyTargetPoser";
import { prepareBoneEndTargets } from "../body-correctives/prepareBoneEndTargets";
import { prepareClosingTargets } from "../body-correctives/prepareClosingTargets";
import { prepareOpeningTargets } from "../body-correctives/prepareOpeningTargets";
import { prepareSwingTargets } from "../body-correctives/prepareSwingTargets";
import { deriveHumanBodyRig } from "../body-rig/deriveHumanBodyRig";
import { humanGazeJoints } from "../eye-rig/humanGazeJoints";
import { admitFigureBranches } from "../figure-rig/admitFigureBranches";
import { bindFigureBranches } from "../figure-rig/bindFigureBranches";
import { extendFigureRig } from "../figure-rig/extendFigureRig";
import { placeFigureBranches } from "../figure-rig/placeFigureBranches";
import type { shoulderBorder } from "../figure-rig/shoulderBorder";
import { activateHumanCalves } from "../muscle-bellies/activateHumanCalves";
import { prepareHumanCalfTargets } from "../muscle-bellies/prepareHumanCalfTargets";
import type { IHumanImplicitContact } from "../self-contact/IHumanImplicitContact";
import { prepareHumanImplicitContact } from "../self-contact/prepareHumanImplicitContact";
import { colorHumanSkin } from "../skin-appearance/colorHumanSkin";
import type { IHumanBodySkin } from "../skin-weights/IHumanBodySkin";
import type { IHumanBodySkinInput } from "../skin-weights/IHumanBodySkinInput";
import { bindHumanBodySkin } from "../skin-weights/bindHumanBodySkin";
import { holdHumanSkinRings } from "../skin-weights/holdHumanSkinRings";
import { canWeighAuthoredOwners } from "../skin-weights/canWeighAuthoredOwners";
import { HUMAN_MOUTH_LINING_OWNERS } from "./HUMAN_MOUTH_LINING_OWNERS";
import { HUMAN_SKIN_ACCURACY } from "./HUMAN_SKIN_ACCURACY";
import { HUMAN_SKIN_FACE_AXES } from "./HUMAN_SKIN_FACE_AXES";
import type { IHumanBone } from "./IHumanBone";
import type { IHumanChannelMotion } from "./IHumanChannelMotion";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import type { IHumanFaceSkin } from "./IHumanFaceSkin";
import type { IHumanFaceSkinInput } from "./IHumanFaceSkinInput";
import type { IHumanHelper } from "./IHumanHelper";
import type { IHumanJawRig } from "./IHumanJawRig";
import type { IHumanSkinChainRig } from "./IHumanSkinChainRig";
import type { IHumanSkinSlide } from "./IHumanSkinSlide";
import type { IHumanSkinStageObserver } from "./IHumanSkinStageObserver";
import type { IHumanSkinSubStageProfile } from "./IHumanSkinSubStageProfile";
import type { IHumanStageKeeper } from "./IHumanStageKeeper";
import type { IPrepareHumanSkinOptions } from "./IPrepareHumanSkinOptions";
import type { IRegisteredHumanConstruction } from "./IRegisteredHumanConstruction";
import type { IRegisteredHumanSkinRig } from "./IRegisteredHumanSkinRig";
import { admitHumanSkinRows } from "./admitHumanSkinRows";
import { alignHumanSkinJoints } from "./alignHumanSkinJoints";
import { bindHumanSkinPiece } from "./bindHumanSkinPiece";
import { compactHumanSkin } from "./compactHumanSkin";
import { deriveHumanJawRig } from "./deriveHumanJawRig";
import { deriveHumanSkinSkeleton } from "./deriveHumanSkinSkeleton";
import { holdHumanSkinRows } from "./holdHumanSkinRows";
import { identifyHumanBodyRows } from "./identifyHumanBodyRows";
import { leastHumanShift } from "./leastHumanShift";
import { pairHumanFissureSides } from "./pairHumanFissureSides";
import { pairHumanSides } from "./pairHumanSides";
import { placeHumanBones } from "./placeHumanBones";
import { prepareHumanFaceSkin } from "./prepareHumanFaceSkin";
import { prepareHumanSkinPoser } from "./prepareHumanSkinPoser";
import { prepareHumanTargetShape } from "./prepareHumanTargetShape";
import { restoreHumanSkin } from "./restoreHumanSkin";
import { smoothSkinNormals } from "./smoothSkinNormals";
import { stateHumanSkinChains } from "./stateHumanSkinChains";
import { trimHumanSkin } from "./trimHumanSkin";

/**
 * Prepare an immutable skinned realistic Human from a registered neutral skin
 * and the rig of its skeleton.
 *
 * Every part beside the skin of the body is a record of its surface, the link that carries it, its
 * material and the chain it bends with, and `bindHumanSkinPiece` hangs each of them.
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
  assembly: "standalone" | "session" = "standalone",
  readBorder?: typeof shoulderBorder,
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

  const pivot: AutoMovieVector3Tuple | undefined = registered.jointPositions.get(
    "jaw",
  );
  if (!pivot) throw new Error("The registered skin has no jaw.");
  const jawNotes: IAutoMovieConstructionDiagnostic[] = [];
  const mouth: IPrepareHumanSkinOptions["mouth"] = options.mouth;
  const jaw: IHumanJawRig = deriveHumanJawRig(
    mouth,
    options.jaw,
    pivot,
    jawNotes,
  );
  const rig: IHumanDerivedSkinRig = alignHumanSkinJoints(
    deriveHumanSkinSkeleton(
      registered,
      construction,
      jaw,
      options.eyeTurn,
      options.jointRanges,
    ),
    registered,
  );
  const restBones: readonly IAutoMovieResolvedBone[] = placeHumanBones(
    rig.skeleton.bones,
  );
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
    jawRig: jaw,
    accuracy,
    bones: rig.skeleton.bones,
    notes: pieceNotes,
  });
  const chainRigs: readonly IHumanSkinChainRig[] = [...chains.values()];
  const gaze: readonly IHumanChannelMotion[] = humanGazeJoints(options.eyeTurn);
  const body: IHumanHelper[] = deriveHumanBodyRig(restBones);
  // The lids' helpers join once the skin shows where the lids meet.
  const helpers: IHumanHelper[] = [
    ...chainRigs.flatMap((chain) => chain.helpers),
    ...body,
  ];
  lap("skeleton");

  // All following fields address the vertices of the surviving surface.
  const trim = () => trimHumanSkin(
    source,
    onRemap === undefined
      ? undefined
      : (map): void => {
          const start: number = performance.now();
          onRemap(map);
          clock += performance.now() - start;
        },
  );
  const mesh = options.observe ? options.observe("human.trimSkin", trim) : trim();
  const vertexCount: number = mesh.positions.length / 3;

  const coordinates: Float64Array = mesh.normalizedCoordinates;
  lap("coordinates");

  const palette: string[] = [
    ...rig.skeleton.bones.map((bone: IHumanBone): string => bone.bone),
    ...body.map(
      (helper: IHumanHelper): string => helper.bone,
    ),
  ];
  const paletteIndex: Map<string, number> = new Map(
    palette.map((j: string, i: number): [string, number] => [j, i]),
  );

  // A registered surface shares indices across its seams, so two of its rows at
  // one place are the two sides of a closed fissure and stay two.
  const { held, plates }: ReturnType<typeof holdHumanSkinRows> = holdHumanSkinRows(
    {
      owners: mesh.owners,
      coordinates: mesh.coordinates,
      head: paletteIndex.get("head")!,
    },
  );
  lap("weights");

  // A jaw channel slides what the jaw carries by the motion left after the joint
  // turn. A rigid piece takes that as a target, and a chain by its first link.
  const shifts: IHumanSkinSlide[] = jaw.channels
    .filter(
      (channel: IHumanJawRig.IMotion): boolean =>
        AutoMovieGeometryMath.hypot(...channel.residual) > leastHumanShift(accuracy),
    )
    .map(
      (channel: IHumanJawRig.IMotion): IHumanSkinSlide => {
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
  /** What every part beside the skin of the body hangs by. */
  const hung: Omit<Parameters<typeof bindHumanSkinPiece>[1], "links"> =
    { chains, slides: new Map([["jaw", shifts]]), notes: pieceNotes };

  // The registered surface uses the same rest normals as the drawn skin.
  const { positions, indices }: IAutoMovieConstructionRealization.IMesh = mesh;
  const smooth = () => smoothSkinNormals(positions, indices);
  const normals: number[] = options.observe ? options.observe("human.skinNormals", smooth) : smooth();
  lap("normals");

  const keep: IHumanStageKeeper = options.keep ??
    (<I, O>(
    _: string,
    run: (input: I) => O,
    input: I,
  ): O => run(input));
  // The jaw is weighed with the face, and each eye piece moves its own globe.
  const parentOf: ReadonlyMap<string, string | null> = new Map(
    rig.skeleton.bones.map(({ bone, parent }) => [bone, parent]),
  );
  const given: Map<string, string> = new Map();
  for (const joint of [
    ...Object.keys(HUMAN_SKIN_FACE_AXES),
    ...(options.eyePieces ?? []).map(({ joint }) => joint),
  ]) {
    const parent: string | null | undefined = parentOf.get(joint);
    if (parent) given.set(joint, parent);
  }
  // The ribcage spans laterally inside the thorax, so the chest carries rib
  // struts scaled to this skeleton's shoulder breadth and thoracic rise.
  // Without them the midline spine lies farther from the lateral ribcage than
  // the hanging upper arm, leaking arm weight down the flanks.
  const branches: Map<
    string,
    readonly (readonly [IAutoMovieVector3, IAutoMovieVector3])[]
  > = new Map();
  const restByBone: ReadonlyMap<string, IAutoMovieResolvedBone> = new Map(
    restBones.map((b) => [b.bone, b]),
  );
  const thoraxBone: IAutoMovieResolvedBone | undefined = restByBone.get(
    "chest",
  );
  const leftArmBone: IAutoMovieResolvedBone | undefined = restByBone.get(
    "leftUpperArm",
  );
  const rightArmBone: IAutoMovieResolvedBone | undefined = restByBone.get(
    "rightUpperArm",
  );
  if (thoraxBone && leftArmBone && rightArmBone) {
    const cx: number = thoraxBone.worldPosition.x;
    const cy: number = thoraxBone.worldPosition.y;
    const cz: number = thoraxBone.worldPosition.z;
    const ribStruts: (readonly [IAutoMovieVector3, IAutoMovieVector3])[] = [];
    for (const arm of [leftArmBone, rightArmBone]) {
      const rise: number = arm.worldPosition.y - cy;
      const lateral: number = arm.worldPosition.z - cz;
      const front: number = arm.worldPosition.x - cx;
      // Derived: one smooth diagonal thoracic strut per side from the chest
      // joint to 65 % of the rise toward the glenoid and 58 % of the lateral
      // glenoid offset, staying strictly inside the ribcage cavity while
      // winning heat on the lateral chest wall without introducing a
      // horizontal band across the back.
      const sidePt: IAutoMovieVector3 = {
        x: cx + 0.5 * front,
        y: cy + 0.65 * rise,
        z: cz + 0.58 * lateral,
      };
      ribStruts.push([{ x: cx, y: cy, z: cz }, sidePt]);
    }
    branches.set("chest", ribStruts);
  }
  const rings: ReturnType<typeof holdHumanSkinRings> = canWeighAuthoredOwners(
    mesh.owners,
  )
    ? { held: new Map(), missing: [] }
    : holdHumanSkinRings({
        positions,
        indices,
        rest: restBones,
        holds: options.holds ?? [],
      });
  for (const bone of rings.missing) pieceNotes.push({
    node: "skin", contract: "a ring of skin at which the turn of a limb ends",
    detail: `No ring of skin lies clear of the rest of the body round ${bone}. The turns of its neighbours fade out over it.`,
  });
  // Reuse exact sagittal vertex partners when the surface builder supplies them;
  // otherwise discover them geometrically once and share across body, face and contact.
  const partners: Int32Array =
    mesh.partners ??
    (() => {
      const paired: Int32Array = pairHumanSides(positions, indices);
      pairHumanFissureSides(positions, indices, paired);
      return paired;
    })();
  const observer: IHumanSkinStageObserver = { lap, onSubStage: emitSubStage };
  const { boneIndices: bodySlots, weights: bodyWeights, pivots, borrowed, correctives }: IHumanBodySkin = keep(
    "body",
    (input: IHumanBodySkinInput): IHumanBodySkin =>
      bindHumanBodySkin(input, observer),
    {
      positions,
      indices,
      palette,
      jointPositions: rig.jointPositions,
      bones: rig.skeleton.bones,
      jointAxes: rig.jointAxes,
      restFrames: rig.restFrames,
      restBones,
      helpers: body,
      given,
      ends: new Map([
        [
          "jaw",
          [{ x: mouth.menton[0] / 1000, y: mouth.menton[1] / 1000, z: 0 }],
        ],
      ]),
      branches,
      pivots: registered.pivots,
      held,
      rings: {
        limbs: [
          "leftUpperArm",
          "rightUpperArm",
          "leftUpperLeg",
          "rightUpperLeg",
        ],
        bones: rings.held,
      },
      holds: options.holds,
      plates,
      owners: mesh.owners,
      coordinates: mesh.coordinates,
      partners,
    },
  );
  onPivots?.(pivots);
  admitHumanSkinRows({
    positions,
    joints: palette.length,
    boneIndices: bodySlots,
    weights: bodyWeights,
    owners: mesh.owners,
    coordinates: mesh.coordinates,
  });
  lap("bodyCorrectives");

  // A rigid globe turns about the joint of its eye. The lids and the model use the same local coordinates.
  const eyeMeshes: IAutoMovieHumanPreparedSkinEye[] = (options.eyePieces ?? []).flatMap(
    (piece): IAutoMovieHumanPreparedSkinEye[] => {
      const { name, joint } = piece;
      const globe = bindHumanSkinPiece.globe(piece, paletteIndex, pieceNotes);
      if (!globe) return [];
      const origin: AutoMovieVector3Tuple = rig.jointPositions.get(joint)!;
      // The new array is ours. Keep the world-space normals before translation.
      for (let i: number = 0; i < globe.positions.length; ++i)
        globe.positions[i] = globe.positions[i]! - origin[i % 3]!;
      return [{ bone: joint, name, mesh: globe }];
    },
  );
  lap("eyes");

  const shape: ReturnType<typeof prepareHumanTargetShape> =
    prepareHumanTargetShape({ positions, normals, indices }, emitSubStage);
  // The jaw and mixtures compare the drawn skin with the unrounded input.
  // This preparation alone owns the rounded rows, even on a face cache hit.
  const restPositions: Float32Array = Float32Array.from(positions);
  const {
    palette: joints, boneIndices, weights, rig: skinRig, targets: faceTargets,
    notes: faceNotes,
  }: IHumanFaceSkin = keep(
    "face",
    (input: IHumanFaceSkinInput): IHumanFaceSkin =>
      prepareHumanFaceSkin(input, observer, shape, restPositions, partners, readBorder),
    {
      accuracy,
      mesh: {
        positions,
        indices,
        coordinates: mesh.coordinates,
        owners: mesh.owners,
        ...(mesh.net && { net: mesh.net }),
      },
      normals,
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
      chains: chainRigs.map(({ expressionJoints, floor, motions }) => ({
        expressionJoints,
        floor,
        motions,
      })),
    },
  );
  const boundMesh: IAutoMovieMesh = identifyHumanBodyRows({
    positions,
    normals,
    uvs: null,
    indices,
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
  });

  // The projector bakes pure flexion without morph weights. It needs the
  // final jaw binding, but neither the expression targets nor mouth meshes.
  function prepareContact(): IHumanImplicitContact {
    const observe: ((part: string) => void) | undefined =
      options.onContactProgress;
    // How the work is watched and divided does not decide the contact.
    type IInput = Omit<
      Parameters<typeof prepareHumanImplicitContact>[0],
      "divide" | "onProgress" | "onSubStage" | "partners"
    >;
    const run = (input: IInput): IHumanImplicitContact =>
      prepareHumanImplicitContact({
        ...input,
        partners,
        divide: options.divide,
        onSubStage: emitSubStage,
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
  const lines: ReturnType<typeof lineSkinBones> = lineSkinBones({
    rest: restBones,
    parents: new Map(
      rig.skeleton.bones.map(({ bone, parent }) => [bone, parent]),
    ),
    helpers: new Map(
      body.flatMap(({ bone, parent, segmentTwist }): [string, string][] =>
        segmentTwist === undefined ? [] : [[bone, parent]],
      ),
    ),
    given,
    branches,
  });
  const tBodyPoser: number = emitSubStage === undefined ? 0 : performance.now();
  const bodyPoser = prepareBodyTargetPoser(boundMesh, skinRig);
  const tCalf: number = emitSubStage === undefined ? 0 : performance.now();
  const calfTargets: IAutoMovieMeshMorphTarget[] = activateHumanCalves(prepareHumanCalfTargets({
    positions,
    normals,
    indices,
    jointPositions: rig.jointPositions,
    restFrames: rig.restFrames,
    accuracy,
  }, shape, partners));
  const tBoneEnds: number = emitSubStage === undefined ? 0 : performance.now();
  const boneEndTargets: IAutoMovieMeshMorphTarget[] = prepareBoneEndTargets(
    { positions, normals, indices, accuracy },
    restBones,
    { axes: rig.jointAxes, rests: rig.restFrames },
    options.boneEnds ?? [],
    shape,
    partners,
  );
  const tSwing: number = emitSubStage === undefined ? 0 : performance.now();
  const swingTargets: IAutoMovieMeshMorphTarget[] = prepareSwingTargets(
    boundMesh, skinRig, lines, accuracy, shape, bodyPoser, partners,
  );
  const tOpening: number = emitSubStage === undefined ? 0 : performance.now();
  const openingTargets: IAutoMovieMeshMorphTarget[] = prepareOpeningTargets(
    boundMesh, skinRig, lines, accuracy, shape, bodyPoser, partners,
  );
  const tClosing: number = emitSubStage === undefined ? 0 : performance.now();
  const closingTargets: IAutoMovieMeshMorphTarget[] = prepareClosingTargets(
    boundMesh, skinRig, accuracy, shape, bodyPoser, partners,
  );
  if (emitSubStage !== undefined) {
    const tEndBody: number = performance.now();
    emitSubStage({
      stage: "faceUnits",
      subStage: "bodyMorphTargets",
      milliseconds: tEndBody - tBodyPoser,
      counts: {
        poserMs: Math.round(tCalf - tBodyPoser),
        calfMs: Math.round(tBoneEnds - tCalf),
        boneEndsMs: Math.round(tSwing - tBoneEnds),
        swingMs: Math.round(tOpening - tSwing),
        openingMs: Math.round(tClosing - tOpening),
        closingMs: Math.round(tEndBody - tClosing),
        totalTargets:
          calfTargets.length +
          boneEndTargets.length +
          swingTargets.length +
          openingTargets.length +
          closingTargets.length,
      },
    });
  }
  const targets: IAutoMovieMeshMorphTarget[] = [
    ...faceTargets,
    ...calfTargets,
    ...boneEndTargets,
    ...swingTargets,
    ...openingTargets,
    ...closingTargets,
  ];
  lap("faceUnits");

  const tMouthPieces: number =
    emitSubStage === undefined ? 0 : performance.now();
  // The finished rig also has the lids, the chains and the twist joints.
  let extension: ReturnType<typeof extendFigureRig> | undefined;
  if (options.branches?.length) {
    // A caller may also supply a construction directly, without a compiler.
    const anchors = new Map(restBones.map((bone) => [bone.bone, AutoMovieGeometryRigidTransform.bone(bone)]));
    const admitted = admitFigureBranches(
      options.branches,
      new Set(anchors.keys()),
      "human.skin",
    );
    for (const { segments, reason, expected } of admitted.warnings)
      pieceNotes.push({ node: segments.join("."), contract: expected, detail: reason });
    if (admitted.value.length)
      extension = extendFigureRig(skinRig.rig, admitted.value, (parent) =>
        AutoMovieGeometryRigidTransform.prepareRelative(anchors.get(parent)!)(AutoMovieGeometryRigidTransform.inverse(registered.bindings.get(parent)!.inverseBind)));
  }
  const drawing = extension ? { ...skinRig, rig: extension.rig } : skinRig;
  const neutral = extension ? prepareHumanSkinPoser(drawing).rest : undefined;
  const links: ReadonlySet<string> = new Set(
    drawing.rig.links.map(({ id }) => id),
  );
  const mouthMeshes: IAutoMovieHumanPreparedSkinMouthPart[] = [
    ...options.mouthPieces ?? [],
    ...options.pieces ?? [],
    ...extension && neutral ? bindFigureBranches(placeFigureBranches(
      extension, new Map(neutral.map((bone) => [bone.bone, AutoMovieGeometryRigidTransform.bone(bone)])),
    )) : [],
  ].flatMap((piece): IAutoMovieHumanPreparedSkinMouthPart[] => {
    const part: IAutoMovieHumanPreparedSkinMouthPart | undefined = bindHumanSkinPiece(piece, { ...hung, links });
    return part ? [part] : [];
  });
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
  const painted: ReturnType<typeof colorHumanSkin> = colorHumanSkin(
    mesh,
    eyeMeshes.map((eye) => ({
      positions: eye.mesh.positions,
      iris: options.eyePieces?.find(({ name }) => name === eye.name)?.iris,
    })),
  );
  eyeMeshes.forEach(({ mesh: globe }, k): void => {
    const colors: number[] | null = painted.eyes[k]!;
    if (colors) globe.colors = colors;
  });
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "mouth",
      subStage: "mucosaColors",
      milliseconds: performance.now() - tMouthColors,
      counts: {
        vertices: vertexCount,
        liningVertices: painted.lining,
      },
    });
  }
  lap("mouth");

  const bodyMesh: IAutoMovieMesh = {
    positions: restPositions,
    normals,
    uvs: null,
    ...(painted.skin && { colors: painted.skin }),
    indices,
    skin: boundMesh.skin,
    ...(targets.length === 0 ? {} : { targets }),
  };

  if (options.contact !== false) {
    const implicit: IHumanImplicitContact = prepareContact();
    if (implicit.targets.length > 0)
      bodyMesh.targets = [...(bodyMesh.targets ?? []), ...implicit.targets];
    if (implicit.contact !== null) bodyMesh.contact = implicit.contact;
    for (const { bone, from, to, distance, tolerance } of implicit.missed ?? []) pieceNotes.push({
      node: "skin", contract: "the baked contact of a hinge keeps its tolerance between two samples",
      detail: `Between ${from} and ${to} degrees of flexion of ${bone}, ` + (distance === Infinity
        ? `no angle was sampled, so the error is unknown (limit ${1000 * tolerance} mm).`
        : `the largest sampled or estimated contact error is ${1000 * distance} mm (limit ${1000 * tolerance} mm). ` +
          "The error at other angles is unknown."),
    });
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
    rig: drawing,
    body: null,
    materials: [...painted.materials, ...options.materials ?? []],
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
    restBones: neutral ?? bodyPoser.rest,
    model,
    bodyMesh,
    eyeMeshes,
    mouthMeshes,
    coordinates,
    ...(mesh.net && { surfaceNet: mesh.net }),
    stationSpans: mesh.stationSpans,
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
  // A session supplies the final identity and any requested appearance before
  // assembly. A standalone drawing already has its final parts here.
  const made = assembly === "standalone" ? AutoMovieGeometryModel.assembleModel(model) : null;
  if (made) {
    for (const finding of [...made.success ? [] : made.errors, ...made.warnings ?? []])
      notes.push({
        node: "skin",
        contract: "the drawing binds its parts to its materials and rig",
        detail: `${finding.segments.join(".")}: ${finding.reason}`,
      });
    if (!made.value)
      throw new RangeError("No part of the prepared skin could be assembled.", { cause: made });
  }
  const prepared: IAutoMovieHumanPreparedSkin = restoreHumanSkin(made?.value ? { ...data, model: made.value } : data);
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
