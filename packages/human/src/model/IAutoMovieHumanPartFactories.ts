import type {
  AutoMovieBodySide,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanEar,
  IAutoMovieHumanParts,
} from "@automovie/interface";

import type { IHumanEar } from "../internal/profile-loft/face/IHumanEar";

/**
 * Independent builders available to one construction.
 *
 * Supply these as `modelFactories.human` to each compiler and to the
 * parameter and preparation readers in every process. Only the selected
 * names, revisions and controls travel with the person. Use a new revision
 * whenever a builder, its input rules or its findings change.
 */
export interface IAutoMovieHumanPartFactories {
  /** Additional ear builders by name. The built-in names remain reserved. */
  readonly ears?: Readonly<Record<string, IAutoMovieHumanPartFactories.IEar>>;
  /** Builders for sections of a continuous trunk, limb or digit drawing. */
  readonly sections?: Readonly<Record<string, IAutoMovieHumanPartFactories.ISections>>;
}

export namespace IAutoMovieHumanPartFactories {
  /** An ellipse around a bone before fitting girths and applying relief. */
  export interface IStation {
    /** Bone index plus distance along that bone in bone lengths. Keep this address. */
    readonly place: number;
    /** Depth divided by breadth. */
    readonly ratio: number;
    /** Relative diagonal lift of the ellipse, greater than minus one. */
    readonly square: number;
    /** Centre coordinates in mean radii from the bone. */
    readonly side: number;
    readonly front: number;
  }

  export interface ISectionInput {
    readonly selection: IAutoMovieHumanParts.ISection;
    /** Absent for a central region. */
    readonly side?: AutoMovieBodySide;
    /** Resolved body dimensions. Lengths and joint coordinates are in millimetres. */
    readonly measurements: IAutoMovieHumanBodyMeasures;
    /** Native joint names and positions in the left, up, forward frame. */
    readonly joints: Readonly<Record<string, AutoMovieVector3Tuple>>;
    readonly accuracyMm: number;
    /** Ordered in the local frame of a left limb. The assembler reflects the right once. */
    readonly stations: readonly IStation[];
  }

  /** A pure section builder. Return the same station addresses in order. */
  export interface ISections {
    readonly revision: string;
    readonly prepare: (input: ISectionInput) => {
      readonly stations: readonly IStation[];
      readonly notes?: readonly IAutoMovieConstructionDiagnostic[];
    };
  }

  /** Curves in the ear plate shared by the outer shell and its cut in the head. */
  export type IEarProfile = IHumanEar;

  /** One side in the left, up, forward frame in millimetres, before reflection. */
  export interface IEarInput {
    /** Anatomical side. The assembler reflects a right profile once. */
    readonly side: AutoMovieBodySide;
    readonly measurements: Readonly<IAutoMovieHumanEar>;
    readonly selection: IAutoMovieHumanParts.IEar;
    /** Greatest drawing error in millimetres. */
    readonly accuracyMm: number;
    /** Ear attachment on the resolved head, in millimetres. */
    readonly tragion: AutoMovieVector3Tuple;
    /** Left distance to the skull surface in millimetres. */
    readonly skull: (height: number, ahead: number) => number;
    /** Construct the measured ear with an optional radial outline by turn. */
    readonly anatomical: (outline?: (turn: number) => number) => IEarProfile;
    /** Report a missed construction requirement beside the closest profile. */
    readonly report: (note: IAutoMovieConstructionDiagnostic) => void;
  }

  /** A pure builder of a complete plate, including its join and hollow. */
  export interface IEar {
    /** Stable identity of this implementation within its name. */
    readonly revision: string;
    /** Whether this implementation requires the authored radial outline. */
    readonly outline: boolean;
    readonly prepare: (input: IEarInput) => IEarProfile;
  }
}
