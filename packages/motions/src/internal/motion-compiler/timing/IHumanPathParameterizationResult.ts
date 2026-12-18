/**
 * A TOPP-RA parameterisation (`ParametrizationData`).
 */
export interface IHumanPathParameterizationResult {
  /**
   * How it ended (`ReturnCode`).
   */
  status: "ok" | "controllable" | "forward";

  /**
   * The squared path velocity x_i at each gridpoint (`parametrization`).
   */
  parametrization: number[];

  /**
   * Each gridpoint's controllable set of x, its least and greatest.
   */
  controllable: [number, number][];
}
