import type {
  AutoMovieSkinJoint,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieExpressionJoint,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshPhysicalVertices,
  IAutoMovieSkeleton,
  IAutoMovieVisemeJoint,
} from "@automovie/interface";

import type { IHumanJawRig } from "./IHumanJawRig";

/** The binding of the face, with that of the whole skin that it completes. */
export interface IHumanFaceSkin {
  /** Joint names in skin slot order, the lids' helpers last. */
  readonly palette: AutoMovieSkinJoint[];

  /** Palette slots per vertex, aligned with `weights`. */
  readonly boneIndices: number[];

  /** Influences per vertex at the steps that the archive stores. */
  readonly weights: number[];

  /** The skeleton with every helper and the floor of the tongue. */
  readonly skeleton: IAutoMovieSkeleton;

  /** The vertices that lie at one place, or undefined when none does. */
  readonly physicalVertices: IAutoMovieMeshPhysicalVertices | undefined;

  /** Targets of the expressions, the lids and the jaw. */
  readonly targets: IAutoMovieMeshMorphTarget[];

  /** Each expression channel's motions of joints. */
  readonly expressionJoints: IAutoMovieExpressionJoint[];

  /** Each viseme's motions of joints. */
  readonly visemeJoints: IAutoMovieVisemeJoint[];

  /** The jaw's motion under each viseme. */
  readonly visemeJaws: IHumanJawRig.IMotion[];

  /** What the lids and the lips of this skin do not do as they should. */
  readonly notes: readonly IAutoMovieConstructionDiagnostic[];
}
