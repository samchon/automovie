import {
  type AutoMovieGeometryImplicitSkinning,
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryRigOperations as Rig,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type {
  AutoMovieViseme,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieGeometryError,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinMouthPart,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMotionSample,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { HUMAN_VISEME_TONGUE_CONTACTS } from "./HUMAN_VISEME_TONGUE_CONTACTS";
import type { IHumanTongueLiningQuery } from "./IHumanTongueLiningQuery";
import type { IHumanVisemeTongueContact } from "./IHumanVisemeTongueContact";
import type { IPreparedMeshBuffers } from "./archive/IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "./archive/readPreparedMeshBuffers";
import { viewPreparedMesh } from "./archive/viewPreparedMesh";
import { fitHumanTongueContact } from "./fitHumanTongueContact";
import { humanSpeechLining } from "./humanSpeechLining";
import { humanVisemeTongueLandmarks } from "./humanVisemeTongueLandmarks";
import { nameHumanSkinMiss } from "./nameHumanSkinMiss";
import { prepareHumanExpression } from "./prepareHumanExpression";
import { prepareHumanSkinTargetShape } from "./prepareHumanSkinTargetShape";
import { prepareHumanTongueLiningQuery } from "./prepareHumanTongueLiningQuery";

/**
 * Bake tongue contact on the seven consonants after preparing the rig.
 *
 * The pose solver moves a landmark. Its neighbouring surface may still
 * cross the palate. Engwall 2001, "Modeling the Talking Tongue" (Lund
 * University Working Papers 49, 30-33), section 5, constrains the articulated
 * tongue to the mouth boundary.
 * Use ordered sections as in VocalTractLab and read the lower crowns for
 * dental contact. Store the constrained positions on the tongue's speech
 * targets before any instance reads them. All other parts stay unchanged.
 *
 * @param prepared Skin carrying the fitted jaw and helper motions.
 * @param mouth Oral landmarks in millimetres.
 * @param tongue Bound tongue mesh receiving the speech targets.
 * @param project Reconstruction shared with the posed surface.
 * @param radius Contact support in metres, one rest thickness of the tongue.
 * @param notes Takes the faults of the gestures, which are baked all the same.
 */
export function prepareHumanTongueContacts(
  prepared: Omit<
    IAutoMovieHumanPreparedSkin,
    "coordinate" | "locate" | "instantiate"
  >,
  mouth: IAutoMovieHumanOralAnatomy,
  tongue: IAutoMovieMesh,
  project: AutoMovieGeometryImplicitSkinning.IMeshPlacement,
  radius: number,
  notes: IAutoMovieConstructionDiagnostic[],
): void {
  const lining: IAutoMovieMesh = humanSpeechLining(prepared);
  const {
    skeleton,
    model,
    jointAxes,
    restFrames,
    restBones,
  }: Omit<
    IAutoMovieHumanPreparedSkin,
    "coordinate" | "locate" | "instantiate"
  > = prepared;
  const resolve: ReturnType<typeof AutoMovieGeometryKinematicsOperations.prepareResolvePose> =
    AutoMovieGeometryKinematicsOperations.prepareResolvePose(skeleton, jointAxes, restFrames);
  const express: ReturnType<typeof prepareHumanExpression> = prepareHumanExpression(skeleton, model);
  const follow: ReturnType<typeof Rig.prepareResolveHelperFollow> =
    Rig.prepareResolveHelperFollow(
      skeleton,
      jointAxes,
      restFrames,
    );
  const neutral: IAutoMovieMotionSample = {
    pose: { skeleton: skeleton.id, root: null, joints: [] },
    expression: null,
  };
  function reader(mesh: IAutoMovieMesh): (
    pose: IAutoMoviePose, bones: readonly IAutoMovieResolvedBone[], target: string | number,
    reconstruct?: AutoMovieGeometryImplicitSkinning.IMeshPlacement,
    tell?: (missed: AutoMovieGeometryImplicitSkinning.IMiss) => void,
  ) => Float64Array {
    const meshPositions: ArrayLike<number> =
      readPreparedMeshBuffers(mesh)?.positions ?? mesh.positions;
    const skin: AutoMovieGeometryImplicitSkinning.IMeshPlacement["skin"] = mesh === tongue
      ? project.skin
      : AutoMovieGeometrySkinning.prepareSkinMeshInto(
          viewPreparedMesh(mesh),
          restBones,
          skeleton.helpers,
        );
    const output: Float64Array = new Float64Array(meshPositions.length);
    const targets: readonly IAutoMovieMeshMorphTarget[] = mesh.targets ?? [];
    const targetIndexByName: Map<string, number> = new Map(
      targets.map(
        (t: IAutoMovieMeshMorphTarget, i: number): [string, number] => [
          t.name,
          i,
        ],
      ),
    );
    const morph: ReturnType<typeof AutoMovieGeometrySkinning.prepareMorphTargetWeights> =
      AutoMovieGeometrySkinning.prepareMorphTargetWeights(targets);
    return (
      pose: IAutoMoviePose, bones: readonly IAutoMovieResolvedBone[], target: string | number,
      reconstruct?: AutoMovieGeometryImplicitSkinning.IMeshPlacement,
      tell?: (missed: AutoMovieGeometryImplicitSkinning.IMiss) => void,
    ): Float64Array => {
      const driven: (number | undefined)[] = morph(pose);
      const index: number = typeof target === "number"
        ? target
        : (targetIndexByName.get(target) ?? -1);
      const weights: (number | undefined)[] = reconstruct && index >= 0
        ? driven.slice()
        : driven;
      if (index >= 0) weights[index] = 1;
      if (reconstruct) {
        const missed: AutoMovieGeometryImplicitSkinning.IMiss | undefined =
          reconstruct.project(bones, output, driven, pose.helpers, weights, matrices);
        if (missed) tell?.(missed);
      } else skin(bones, output, weights, pose.helpers);
      return output;
    };
  }
  const surface: ReturnType<typeof reader> = reader(lining);
  const articulate: ReturnType<typeof reader> = reader(tongue);
  const lower: IAutoMovieMesh | undefined = prepared.mouthMeshes.find(
    (p: IAutoMovieHumanPreparedSkinMouthPart): boolean => p.name === "mouth.teeth.lower",
  )?.mesh;
  const incisors: ReturnType<typeof reader> | undefined =
    lower === undefined ? undefined : reader(lower);
  const tongueBuffers: IPreparedMeshBuffers | undefined =
    readPreparedMeshBuffers(tongue);
  const tonguePositions: ArrayLike<number> =
    tongueBuffers?.positions ?? tongue.positions;
  const tongueNormals: ArrayLike<number> | null =
    tongueBuffers?.normals ?? tongue.normals;
  const tongueIndices: ArrayLike<number> | null =
    tongueBuffers?.indices ?? tongue.indices;
  if (tongueNormals === null || tongueIndices === null)
    throw new Error("Tongue contact baking needs indexed tongue normals.");
  const carried: Float64Array = new Float64Array(tonguePositions.length);
  const shape: ReturnType<typeof prepareHumanSkinTargetShape> = prepareHumanSkinTargetShape(
    {
      positions: tonguePositions,
      normals: tongueNormals,
      indices: tongueIndices,
    },
  );
  const vertices: number[] = Array.from(
    { length: tonguePositions.length / 3 },
    (_: unknown, i: number): number => i,
  );
  const matrices: Float64Array = new Float64Array(9 * vertices.length);
  const { points, places }: ReturnType<typeof humanVisemeTongueLandmarks> =
    humanVisemeTongueLandmarks(mouth.tongue, mouth);
  const liningQuery: IHumanTongueLiningQuery = prepareHumanTongueLiningQuery(
    lining.positions,
    lining.indices!,
    true,
  );
  const targets: IAutoMovieMeshMorphTarget[] = [...(tongue.targets ?? [])];
  for (const [viseme, contact] of Object.entries(
    HUMAN_VISEME_TONGUE_CONTACTS,
  ) as [
    AutoMovieViseme, IHumanVisemeTongueContact,
  ][]) {
    const name: string = `viseme_${viseme}`;
    const pose: IAutoMoviePose = follow(express(neutral, { [viseme]: 1 }).sample.pose);
    const bones: readonly IAutoMovieResolvedBone[] = resolve(pose);
    const posed: Float64Array = surface(pose, bones, name);
    liningQuery.refit(posed);
    const index: number = targets.findIndex(
      (t: IAutoMovieMeshMorphTarget): boolean => t.name === name,
    );
    // The reader borrows one output buffer. Retain the rigid jaw sample
    // before reading the same mesh with the articulated helper chain.
    const base = (pose.helpers ?? []).filter(({ bone }) => bone === "tongueBase");
    carried.set(articulate({ ...pose, helpers: base }, bones, index));
    const teethPosed: Float64Array | undefined =
      contact.place === "edge" ? incisors?.(pose, bones, name) : undefined;
    const tonguePosed: Float64Array = articulate(pose, bones, index, project, (missed) => {
      const finding: IAutoMovieGeometryError = nameHumanSkinMiss("mouth.tongue", missed);
      notes.push({
        node: "mouth.tongue", contract: "the skin follows its strain", detail: `In ${name}: ${finding.reason}`, findings: [finding],
      });
    });
    const fitted: IAutoMovieMeshMorphTarget = fitHumanTongueContact({
      tongue,
      name,
      shape,
      vertices,
      original: targets[index],
      carried,
      tip: contact.point === "tip",
      teeth: teethPosed,
      posed: tonguePosed,
      matrices,
      point: points[contact.point],
      target: places[contact.place],
      radius,
      query: liningQuery.query,
      isAdmissible: liningQuery.isAdmissible,
    }, notes);
    if (index < 0) targets.push(fitted);
    else targets[index] = fitted;
  }
  tongue.targets = targets;
}
