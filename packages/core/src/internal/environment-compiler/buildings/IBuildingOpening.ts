import type { IAutoMovieTransform } from "@automovie/interface";

import type { IBuildingFill } from "./IBuildingFill";

/** A hole that fits its wall. */
export interface IBuildingOpening {
  /** Its id. */
  readonly id: string;

  /** What it is called. */
  readonly kind: string;

  /** Index of its wall in the storey. */
  readonly wall: number;

  /** The room that its frame's `+Z` leaves. */
  readonly from: string;

  /** What that `+Z` points to, or `null` for the outdoors. */
  readonly to: string | null;

  /** Its middle along the wall's own direction, metres. */
  readonly center: number;

  /** Height of its foot above the floor, metres. */
  readonly sill: number;

  /** What it holds. */
  readonly fill: IBuildingFill;

  /** The middle of its foot in the building. */
  readonly frame: IAutoMovieTransform;
}
