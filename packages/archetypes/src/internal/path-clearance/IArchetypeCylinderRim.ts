import type { IArchetypeRoundHull } from "./IArchetypeRoundHull";

/** One admitted cylinder's private rim, filled on the first matching shape read. */
export interface IArchetypeCylinderRim {
  readonly radius: number;
  readonly height: number;
  prepared?: IArchetypeRoundHull;
}
