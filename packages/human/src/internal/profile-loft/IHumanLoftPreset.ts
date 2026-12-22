import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLoftPart } from "./IHumanLoftPart";

/** Sketches of one person and how their lofts are joined and cut. */
export interface IHumanLoftPreset {
  /** Joints the sketches were drawn on, in millimetres: left, up, forward. */
  readonly joints: Readonly<Record<string, AutoMovieVector3Tuple>>;
  readonly parts: Readonly<Record<string, IHumanLoftPart>>;
  readonly assembly: IHumanLoftPreset.INode;
}

export namespace IHumanLoftPreset {
  /** A part by name, a join or cut, or a node with its reflection. */
  export type INode = string | IBlend | IPair;

  export interface IBlend {
    /** A difference takes every later child away from the first. */
    readonly type: "union" | "difference";
    /** Width of the round transition in millimetres. Zero leaves an edge. */
    readonly radius: number;
    readonly children: readonly INode[];
  }

  export interface IPair {
    readonly type: "pair";
    /** Width of the round transition between both sides. */
    readonly radius: number;
    readonly child: INode;
  }
}
