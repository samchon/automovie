import type {
  IAutoMovieModel,
  IAutoMovieOperationState,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IBuildingLeaf } from "./IBuildingLeaf";

/**
 * What an opening is and holds, about the middle of its foot on the wall's centre
 * line.
 */
export interface IBuildingFill {
  /** Width of the hole, metres. */
  readonly width: number;

  /** Height of the hole, metres. */
  readonly height: number;

  /** The part of the hole that a body passes, or `null` for none. */
  readonly clear: IBuildingFill.IClear | null;

  /** Whether nothing that moves stands in the clear part as stated. */
  readonly passable: boolean;

  /** What does not move, or `null` for an empty hole. */
  readonly frame: IAutoMovieModel | null;

  /** What moves, each after the one that carries it. */
  readonly leaves: readonly IBuildingLeaf[];

  /** The travels it can stand at; none when nothing moves. */
  readonly states: readonly IAutoMovieOperationState[];

  /** Id of the state that it stands at. */
  readonly state: string;

  /** The model's joints and sites at rest, by id. */
  readonly sites: ReadonlyMap<string, IAutoMovieTransform>;
}
export namespace IBuildingFill {
  /** A clear passage. */
  export interface IClear {
    /** Its middle along the wall, metres. */
    readonly center: number;

    /** Height of its foot above the hole's, metres. */
    readonly foot: number;

    /** Its width, metres. */
    readonly width: number;

    /** Its height, metres. */
    readonly height: number;
  }
}
