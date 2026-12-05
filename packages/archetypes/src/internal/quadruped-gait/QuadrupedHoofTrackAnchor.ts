import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

import type { IQuadrupedHoofTrackWorldAnchor } from "./IQuadrupedHoofTrackWorldAnchor";

/** Stored hoof geometry for straight, world-anchored or uncovered footing. */
export type QuadrupedHoofTrackAnchor = IStraightAnchor | IQuadrupedHoofTrackWorldAnchor | IUncoveredAnchor;

/** The fixed foothold for a straight stance. */
interface IStraightAnchor {
  kind: "straight";
  local: number;
  progress: number;
  travel: number;
}

interface IUncoveredAnchor {
  kind: "uncovered";
  refusal: AutoMovieArchetypeRefusal;
}
