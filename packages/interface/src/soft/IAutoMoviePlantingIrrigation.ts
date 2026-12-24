/**
 * How a planting is watered.
 *
 * The supply names an architectural element rather than a typed service-network
 * port. Binding validation checks that reference, the daily demand and the join
 * with {@link fluidDomain}; this record does not prove service capacity or water
 * delivery.
 */
export interface IAutoMoviePlantingIrrigation {
  /** Id of the environment element acting as the supply port. */
  port: string;

  /**
   * Water demand in litres per day; strictly positive.
   *
   * @exclusiveMinimum 0
   */
  demandLitresPerDay: number;

  /**
   * What the author calls the water the supply carries, such as rainwater. No
   * program reads it.
   */
  medium: string;

  /**
   * Id of the fluid domain the planting stands in, or `null` when it does not.
   *
   * Citing a domain is what makes a planting stand in water: every member must
   * then root at or below the domain's free surface, or in the depth that the
   * recipe's {@link IAutoMoviePlantingFooting.depth} states.
   */
  fluidDomain: string | null;
}
