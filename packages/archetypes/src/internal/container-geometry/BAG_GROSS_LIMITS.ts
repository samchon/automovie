/**
 * Published limits on the mass of a bag and its contents together, kilograms.
 *
 * @reference IATA, Passenger Baggage Rules,
 *   https://www.iata.org/en/programs/ops-infra/baggage/passenger-baggage-rules/:
 *   a single piece weighs at most 32 kg.
 */
export const BAG_GROSS_LIMITS: Readonly<{ iataPiece: number }> = {
  iataPiece: 32,
};
