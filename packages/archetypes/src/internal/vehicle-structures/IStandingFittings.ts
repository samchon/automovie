/** What a vehicle carries for its standing passengers. */
export interface IStandingFittings {
  /**
   * How many straps share the overhead rail's length evenly, each half a step
   * from the rail's ends. A loop handle is 0.17 m long, so leave a step longer
   * than that.
   *
   * @type uint32
   * @minimum 1
   */
  straps: number;
}
