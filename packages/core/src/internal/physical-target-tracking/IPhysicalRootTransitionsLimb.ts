import type {
  AutoMovieCoreXpbdBody,
} from "../../physics/AutoMovieCoreXpbdBody";

export interface IPhysicalRootTransitionsLimb {
  bone: string;
  carriers: readonly AutoMovieCoreXpbdBody[];
}
