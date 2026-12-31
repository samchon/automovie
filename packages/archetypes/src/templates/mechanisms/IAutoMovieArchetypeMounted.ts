import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartRef,
  IAutoMoviePartSlot,
  IAutoMoviePartUse,
} from "@automovie/interface";

/** A filling at one port, or a keyed copy at each of several ports. */
export type IAutoMovieArchetypeMounted =
  | IAutoMovieArchetypeMounted.IFixed
  | IAutoMovieArchetypeMounted.IMoving;

export namespace IAutoMovieArchetypeMounted {
  /** What every mounted slot states. */
  export interface IBase {
    readonly part: IAutoMoviePart | IAutoMoviePartUse;
    readonly demand: IAutoMoviePartSlot.IDemand & { readonly mount: string };
    readonly at: IAutoMoviePartRef | { readonly copies: Readonly<Record<string, IAutoMoviePartRef>> };
    /** Port on the filling to join when it differs from the slot's alignment mount. */
    readonly joinPort?: string;
    /** Name of the join and control, when it differs from the slot's name. */
    readonly joinName?: string;
    /** Publish local names under these keys, suffixed by the copy key for a row. */
    readonly publish?: Partial<Record<"controls" | "sites" | "ports" | "bands", Readonly<Record<string, string>>>>;
  }

  /** A fixed slot. */
  export interface IFixed extends IBase {
    readonly joint?: undefined;
    readonly follows?: undefined;
    readonly locks?: undefined;
  }

  /** What a joint of a slot may add. `Leaves`, `Slides` and `Posed` take it beside their own range. */
  export interface IMotion {
    /** The joint goes along with a named coordinate of the same assembly. */
    readonly follows?: IRatio | IStroke;
    /** A choice of the draw under which the joint moves, and the option under which it is fixed. */
    readonly locks?: { readonly axis: string; readonly moving: string; readonly fixed: string };
  }

  /** A moving slot. */
  export interface IMoving extends IBase, IMotion {
    readonly joint: Omit<IAutoMoviePartAxis, "from" | "to">;
  }

  /** A fixed ratio, signed, and the follower's value while the leader is at 0. */
  export interface IRatio {
    readonly leader: string;
    readonly ratio: IAutoMovieModelDeclaration.IExpression<string>;
    readonly offset?: IAutoMovieModelDeclaration.IExpression<string>;
  }

  /** Both go their whole ways from 0 together. `true` takes the follower's own whole range. */
  export interface IStroke {
    readonly leader: string;
    readonly stroke: IAutoMovieModelDeclaration.IExpression<string> | true;
  }

  /** What a template publishes beside the names of its slots. */
  export type Publish = Pick<
    IAutoMoviePartAssembly,
    "ports" | "controls" | "sites" | "bands" | "totalKg" | "rig" | "draw" | "ground"
  >;
}
