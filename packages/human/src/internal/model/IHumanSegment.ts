import type { IAutoMovieCombinePhysicalMassProperties } from "@automovie/interface";

/** Mass, centre and inertia of one rigid part of a person, in the frame of its bone. */
export interface IHumanSegment extends IAutoMovieCombinePhysicalMassProperties.IPart {
  /** The bone that carries it. */
  readonly bone: string;
}
