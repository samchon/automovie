import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";

/** Native segments and matching compliance duration after contact. */
export interface IPhysicalSimulationSoftening {
  readonly seconds: number;
  readonly bones: ReadonlyMap<string, AutoMovieCoreXpbdBody>;
}
