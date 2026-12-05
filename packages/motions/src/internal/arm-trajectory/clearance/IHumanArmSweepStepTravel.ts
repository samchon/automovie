/**
 * How far each probe and each shape travels on the way to the next read
 * waypoint, in world, at most: a probe's farthest place from its place at the
 * waypoint read, and a shape's centre's step plus its bounding radius times
 * the chord of its turn, which bounds how far any point of it moves. A pair's
 * carried trajectory strays from the probe's place no farther than the two
 * summed.
 */
export interface IHumanArmSweepStepTravel {
  /**
   * Each probe's farthest place on the way, metres; zero without one.
   */
  probes: Float64Array;

  /**
   * Each shape's farthest point's step on the way, metres.
   */
  shapes: Float64Array;
}
