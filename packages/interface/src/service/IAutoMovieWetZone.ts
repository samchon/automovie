/**
 * One wet or waterproofed region, bound to a logical space of the served
 * environment.
 *
 * A shower room, a plant room with a floor gully, a fountain surround and a
 * roof terrace are the same record with different amounts of water. The point of stating it
 * is that "there is a drain in the render" and "the water has somewhere to go"
 * are different claims: a zone names the membrane that holds the water in, how
 * far it turns up the walls, which way the floor falls, which drains it falls
 * to, and where it hands over to a drier region. Those are the facts a leak is
 * found in, and none of them are visible in a still frame.
 *
 * The zone cites architecture boundaries and service drain nodes by stable id
 * without copying their geometry. `validateWetZones` still checks dangling or
 * foreign citations, duplicate zones and declared obligations; sharing ids does
 * not by itself establish consistency. Slope and upturn are authored scalars,
 * not measurements of a built floor or membrane.
 */
export interface IAutoMovieWetZone {
  /** Stable zone identity within the network. */
  id: string;

  /** Id of the logical space of the served environment this zone covers. */
  space: string;

  /**
   * Water the region is expected to hold or receive in one day of use, in
   * kilograms per square metre of floor. One kilogram is a layer of one
   * millimetre.
   *
   * Of two regions, the one with the smaller amount is the drier, and a boundary
   * between them is a handover. A space without a zone has none.
   *
   * @minimum 0
   */
  water: number;

  /**
   * Whether the region must hold its water. A tanked zone covers every boundary
   * of its space, falls toward its drains, has at least one, and names each
   * boundary to a drier space as a threshold. Nothing of this is asked of
   * another zone.
   */
  tanked: boolean;

  /**
   * Ids of the boundaries the waterproof membrane covers. A tanked zone is
   * expected to have every boundary of its space covered; anything left out is a
   * surface the water can reach and the membrane cannot.
   */
  membrane: string[];

  /**
   * Height in metres the membrane turns up beyond the floor plane; a finite
   * number `>= 0`. `0` states a floor-only membrane, which is a decision rather
   * than an omission.
   */
  upturn: number;

  /**
   * Fall of the floor toward the drains as a dimensionless rise-over-run ratio;
   * a finite number `>= 0`. A tanked zone needs it greater than `0` or the water
   * stands where it lands.
   *
   * @minimum 0
   */
  slope: number;

  /**
   * Ids of the network nodes the floor falls to. Each is expected to stand
   * inside {@link space} and to carry an outgoing port of a system that runs to
   * its root with a liquid.
   */
  drains: string[];

  /**
   * Ids of the boundaries where this zone hands over to a drier region: the
   * upstand at a shower door, the step at a terrace threshold. In a tanked zone
   * every boundary to a drier space is expected to appear.
   */
  thresholds: string[];
}
