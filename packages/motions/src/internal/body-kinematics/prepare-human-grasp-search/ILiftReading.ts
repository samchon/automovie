import type { IStages } from "./IStages";

/** The unjudged lift of one fixed candidate, scoped to its lift reader. */
export interface ILiftReading {
  read: NonNullable<IStages["lift"]>;
  miss: number;
  departure: number;
}
