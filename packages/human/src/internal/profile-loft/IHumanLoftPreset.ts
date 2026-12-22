import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanGirth } from "./IHumanGirth";
import type { IHumanLoftBodies } from "./IHumanLoftBodies";
import type { IHumanLoftPart } from "./IHumanLoftPart";

/** Sketches of one person and how their lofts are joined and cut. */
export interface IHumanLoftPreset {
  /** Joints the sketches were drawn on, in millimetres: left, up, forward. */
  readonly joints: Readonly<Record<string, AutoMovieVector3Tuple>>;
  readonly parts: Readonly<Record<string, IHumanLoftPart>>;
  readonly assembly: IHumanLoftPreset.INode;
  /** Sketches that take a person's girths. Without them every person has the drawn ones. */
  readonly girths?: readonly IHumanGirth[];
  /** Other bodies at the same places. Without them every person has the drawn build. */
  readonly bodies?: IHumanLoftBodies;
  /** Places on the finished skin of the head in the frame of the joints. */
  readonly landmarks: Readonly<Record<IHumanLoftPreset.Landmark, AutoMovieVector3Tuple>>;
  /** Landmarks that move to a person's own places. The others go with the skin round them. */
  readonly places?: readonly IHumanLoftPreset.Landmark[];
}

export namespace IHumanLoftPreset {
  /**
   * Paired landmarks are the left ones. The two `palpebrale` are the margins of the lids before the pupil. `helix` is the
   * rim of the ear at the level of the tragion, and `mastoid` the scalp behind it.
   */
  export type Landmark =
    | "vertex" | "opisthocranion" | "eurion" | "glabella" | "frontotemporale" | "zygion"
    | "nasion" | "pronasale" | "subnasale" | "alare"
    | "labraleSuperius" | "stomion" | "labraleInferius" | "cheilion"
    | "sublabiale" | "pogonion" | "menton" | "cervical" | "gonion"
    | "endocanthion" | "exocanthion" | "palpebraleSuperius" | "palpebraleInferius"
    | "tragion" | "superaurale" | "subaurale" | "postaurale" | "otobasionSuperius" | "helix" | "mastoid";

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
