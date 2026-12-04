import { AutoMovieArchetypeRefusal } from "../../../core/AutoMovieArchetypeRefusal";

import type { IWorldAnchor } from "./IWorldAnchor";

export type Anchor = IStraightAnchor | IWorldAnchor | IUncoveredAnchor;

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
