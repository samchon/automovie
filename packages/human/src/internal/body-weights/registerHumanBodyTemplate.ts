import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import type { IHumanSkinSubStageProfile } from "../skin-rig/IHumanSkinSubStageProfile";
import type { IHumanTongueLiningQuery } from "../skin-rig/IHumanTongueLiningQuery";
import { prepareHumanTongueLiningQuery } from "../skin-rig/prepareHumanTongueLiningQuery";
import type { IHumanThinPlateSpline } from "../thin-plate-spline/IHumanThinPlateSpline";
import { prepareHumanThinPlateSpline } from "../thin-plate-spline/prepareHumanThinPlateSpline";
import type { IHumanBodyTemplateRegistration } from "./IHumanBodyTemplateRegistration";
import type { IHumanBodyWeightSource } from "./IHumanBodyWeightSource";
import type { IHumanBodyWeightTemplate } from "./IHumanBodyWeightTemplate";
import { decodeHumanBodyWeightSource } from "./decodeHumanBodyWeightSource";
import { humanBodyTemplateNormals } from "./humanBodyTemplateNormals";

/**
 * Register the template's surface on a skeleton by their homologous rest
 * joints.
 *
 * @param source The template's packed surface, weights and landmarks.
 * @param target Rest joints in the skin's frame, metres.
 */
export function registerHumanBodyTemplate(
  source: IHumanBodyWeightSource,
  target: ReadonlyMap<AutoMovieSkinJoint, AutoMovieVector3Tuple>,
  onSubStage?: (entry: IHumanSkinSubStageProfile) => void,
): IHumanBodyTemplateRegistration {
  const tSpline: number = onSubStage === undefined ? 0 : performance.now();
  const from: AutoMovieVector3Tuple[] = [];
  const to: AutoMovieVector3Tuple[] = [];
  for (const bone of source.palette) {
    // Helpers have no landmark of their own.
    const origin: AutoMovieVector3Tuple | undefined =
      source.landmarks[bone as AutoMovieHumanoidBone];
    const image: AutoMovieVector3Tuple | undefined = target.get(bone);
    if (origin === undefined || image === undefined) continue;
    from.push(origin);
    to.push(image);
  }
  const spline: IHumanThinPlateSpline = prepareHumanThinPlateSpline(from, to);
  const template: IHumanBodyWeightTemplate = decodeHumanBodyWeightSource(source);
  const { positions: original, indices }: IHumanBodyWeightTemplate = template;
  const positions: Float64Array = new Float64Array(original.length);
  const src: AutoMovieVector3Tuple = [0, 0, 0];
  const mapped: number[] = [];
  for (let i: number = 0; i < original.length; i += 3) {
    src[0] = original[i]!;
    src[1] = original[i + 1]!;
    src[2] = original[i + 2]!;
    spline.map(src, mapped);
    positions[i] = mapped[0]!;
    positions[i + 1] = mapped[1]!;
    positions[i + 2] = mapped[2]!;
  }
  const counts = {
    donorVertices: original.length / 3,
    donorTriangles: indices.length / 3,
  };
  onSubStage?.({
    stage: "bodyTransfer",
    subStage: "tpsAndDecode",
    milliseconds: performance.now() - tSpline,
    counts: { landmarks: from.length, ...counts },
  });
  const tMesh: number = onSubStage === undefined ? 0 : performance.now();
  const surface: IHumanTongueLiningQuery = prepareHumanTongueLiningQuery(
    positions,
    indices,
    { key: source, restPositions: original },
    false,
    true,
  );
  onSubStage?.({
    stage: "bodyTransfer",
    subStage: "signedMeshBuild",
    milliseconds: performance.now() - tMesh,
    counts,
  });
  return { template, spline, positions, surface, normals: humanBodyTemplateNormals(positions, indices) };
}
