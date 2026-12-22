import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLoftPart } from "./IHumanLoftPart";

/** Sketches of one person and how their lofts are joined and cut. */
export interface IHumanLoftPreset {
  /** Joints the sketches were drawn on, in millimetres: left, up, forward. */
  readonly joints: Readonly<Record<string, AutoMovieVector3Tuple>>;
  readonly parts: Readonly<Record<string, IHumanLoftPart>>;
  readonly assembly: IHumanLoftPreset.INode;
  /** Places on the finished skin of the head in the frame of the joints. They follow the head joint. */
  readonly landmarks: Readonly<Record<IHumanLoftPreset.Landmark, AutoMovieVector3Tuple>>;
}

export namespace IHumanLoftPreset {
  /** Paired landmarks are the left ones. */
  export type Landmark =
    | "nasion" | "pronasale" | "subnasale" | "labraleSuperius" | "stomion" | "labraleInferius" | "sublabiale"
    | "pogonion" | "menton" | "cervical" | "endocanthion" | "exocanthion" | "cheilion" | "tragion" | "gonion";

  /** A part by name, a join or cut, an inlay, or a node with its reflection. */
  export type INode = string | IBlend | IInlay | IPair;

  /** A node that stands for another one inside a region. */
  export interface IInlay {
    readonly type: "inlay";
    /** Width of the passage on either side of the region's border. */
    readonly radius: number;
    readonly children: readonly [body: INode, region: INode, inlay: INode];
  }

  export interface IBlend {
    /**
     * A difference takes every later child away from the first. A merge joins
     * overlapping pieces of one skin by the trust of their sketches.
     */
    readonly type: "union" | "difference" | "merge";
    /**
     * Width of the round transition in millimetres. Zero leaves an edge. In a
     * merge, children whose distances differ by much more do not mix. It is
     * never zero.
     */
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
