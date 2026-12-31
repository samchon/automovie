import type { IAutoMovieCompilerLocation } from "../compiler/IAutoMovieCompilerLocation";
import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMoviePartDeclaredFrame } from "./IAutoMoviePartDeclaredFrame";
import type { IAutoMoviePartUse } from "./IAutoMoviePartUse";

/**
 * One named occurrence with a local frame, a rest position on a way or a fixed
 * position relative to a stop.
 */
export type IAutoMoviePartPlacement =
  | IAutoMoviePartPlacement.IFramed
  | IAutoMoviePartPlacement.IAlongWay
  | IAutoMoviePartPlacement.IAtStop;

export namespace IAutoMoviePartPlacement {
  /** Fields shared by all placements. */
  export interface ICommon {
    /** Literal placement identifier unique among sibling placements in the enclosing space. */
    readonly name: string;

    /** Part occurrence instantiated at this placement. */
    readonly use: IAutoMoviePartUse;

    /** Authored source location carried for diagnostics. */
    readonly location?: IAutoMovieCompilerLocation;
  }

  /** Placement positioned by an explicit rigid local frame. */
  export interface IFramed extends ICommon {
    /** Rigid placement frame relative to the containing space, by quaternion, facing vectors or Euler turns. */
    readonly frame: IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;

    readonly along?: never;
    readonly atStop?: never;
  }

  /** Placement seated along a local way by rest distance and optional running site (#8815). */
  export interface IAlongWay extends ICommon {
    readonly frame?: never;
    readonly atStop?: never;

    /**
     * Local route, rest distance in metres, and optional published running site
     * name on the part (#8815).
     */
    readonly along: IAutoMovieModelDeclaration.IBind<
      { readonly way: string; readonly rest: number; readonly site?: string },
      string
    >;
  }

  /** A fixed occurrence aligned with a moving occurrence when it reaches a stop. */
  export interface IAtStop extends ICommon {
    readonly frame?: never;
    readonly along?: never;
    readonly atStop: IAutoMovieModelDeclaration.IBind<IStopBinding, string>;
  }

  /** Align two edges at a stop without changing the moving occurrence's rest position. */
  export interface IStopBinding {
    /** Literal way id in this space. */
    readonly way: string;

    /** Id of the stop on this way whose `place` names this fixed occurrence. */
    readonly stop: string;

    /** Name of the occurrence placed `along` this way in the same space. */
    readonly car: string;

    /** Public site on the moving occurrence whose origin marks the boarding edge midpoint. */
    readonly boarding: string;

    /** Side of the way in the frame at the stop, with +Z forward. */
    readonly side: "-x" | "+x";

    /** Port on the fixed occurrence at the edge midpoint, +Y up and +Z away from the way. */
    readonly edge: string;

    /**
     * Separation between edges along the selected side in metres. Omission means zero.
     *
     * @minimum 0
     */
    readonly gap?: number;
  }
}
