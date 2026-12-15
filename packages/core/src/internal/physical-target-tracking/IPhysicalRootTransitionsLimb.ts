import type {
  AutoMovieCoreXpbdBody,
} from "../../physics/solver/AutoMovieCoreXpbdBody";

export interface IPhysicalRootTransitionsLimb {
  bone: string;
  carriers: readonly AutoMovieCoreXpbdBody[];
}
