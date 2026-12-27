import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieModelReader,
  IAutoMovieTransform,
} from "@automovie/interface";

/** The layout of one space with its installed openings cut into it, in the frame of the space. */
export interface ILaidPartSpace {
  /** The declaration in which each installed opening has the cut of what fills it. */
  readonly layout: IAutoMovieEnvironmentDeclaration;

  /** Each opening that has a wall, by its index in the space's `openings`. */
  readonly openings: ReadonlyMap<number, ILaidPartSpace.IOpening>;

  /** What does not work out, at its place in the space. */
  readonly faults: readonly ILaidPartSpace.IFault[];
}

export namespace ILaidPartSpace {
  /** One opening in its wall. */
  export interface IOpening {
    /** The middle of the opening's foot on the wall's centre line, `+Z` from the first room to the second. */
    readonly frame: IAutoMovieTransform;

    /** Thickness of the wall, metres. */
    readonly wallThickness: number;

    /** The paths of the rooms on both sides from the layout's entries on, `null` for outdoors. */
    readonly endpoints: readonly [readonly string[], readonly string[] | null];
  }

  /** One finding before the space has its own path. */
  export interface IFault {
    readonly kind: IAutoMovieModelReader.Finding;
    readonly segments: readonly (string | number)[];
    readonly reason: string;
    readonly value: string | number | null;
  }
}
