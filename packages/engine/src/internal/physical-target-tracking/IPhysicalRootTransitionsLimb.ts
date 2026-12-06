import type {
  AutoMovieEngineXpbdBody,
} from "../../physics/AutoMovieEngineXpbdBody";

export interface IPhysicalRootTransitionsLimb {
  bone: string;
  carriers: readonly AutoMovieEngineXpbdBody[];
}
