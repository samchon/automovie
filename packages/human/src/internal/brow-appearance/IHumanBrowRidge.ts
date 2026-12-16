import type { AutoMovieCorePchip64 } from "@automovie/core";

import type { IHumanBrowAnchor } from "./IHumanBrowAnchor";

/** Anterior orbital support at the two canthi and the eye centre. */
export interface IHumanBrowRidge {
  readonly medial: IHumanBrowAnchor;
  /** Measured support inward from the medial canthus in metres. */
  readonly cap: number;
  readonly centre: IHumanBrowAnchor;
  readonly lateral: IHumanBrowAnchor;
  /** Outermost continuous support after the lateral canthus. */
  readonly tail: IHumanBrowAnchor;
  /** Shape-preserving height through measured orbital sections. */
  readonly height: AutoMovieCorePchip64;
  /** Superior bound of the seated eye and lid port, in metres. */
  readonly floor: number;
  /** Anterior half-space starts at the eye rotation centre in metres. */
  readonly front: number;
  /** Original triangles eligible for paint, addressed by their first index offset. */
  readonly triangles: number[];
}
