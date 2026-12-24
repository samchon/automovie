import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshPhysicalVertices,
  IAutoMovieSkinRig,
} from "@automovie/interface";

/** The binding of the face, with that of the whole skin that it completes. */
export interface IHumanFaceSkin {
  /** Joint names in skin slot order, the lids' helpers last. */
  readonly palette: string[];

  /** Palette slots per vertex, aligned with `weights`. */
  readonly boneIndices: number[];

  /** Influences per vertex at the steps that the archive stores. */
  readonly weights: number[];

  /** The rig of the whole skin, with the channels of the face, the lids and the tongue. */
  readonly rig: IAutoMovieSkinRig;

  /** The vertices that lie at one place, or undefined when none does. */
  readonly physicalVertices: IAutoMovieMeshPhysicalVertices | undefined;

  /** Targets of the expressions, the lids and the jaw. */
  readonly targets: IAutoMovieMeshMorphTarget[];

  /** What the lids and the lips of this skin do not do as they should. */
  readonly notes: readonly IAutoMovieConstructionDiagnostic[];
}
