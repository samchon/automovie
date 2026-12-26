import type {
  AutoMovieBodySide,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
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
}

export namespace IAutoMovieHumanPartFactories {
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
