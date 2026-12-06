import type {
  IAutoMovieLoftSectionJet,
  IAutoMovieLoftSectionPhase,
  IAutoMovieLoftViewRead,
} from "@automovie/interface";

/*
 * One caller-owned actual station preparation, independent of output density.
 */
export interface IConstructionNativeProfileStation {
  /*
   * Physical station, kernel millimetres.
   */
  at: number;
  /*
   * Existing numeric Point0 closure; a collapsed original has no regular curve.
   */
  point: ((phase: number) => [number, number]) | null;
  /*
   * Same immutable original values for the independently requested phase
   * capability.
   */
  values: IAutoMovieLoftViewRead.IValues;
  /*
   * Lazy original phase2 does not require physical station2.
   */
  phase: ((phi: number) => IAutoMovieLoftSectionPhase) | undefined;
  /*
   * Lazily prepared actual physical2; failures are never cached as success.
   */
  jet: ((phi: number) => IAutoMovieLoftSectionJet) | undefined;
}
