import type { AutoMovieArchetypeStageFittedCarrier } from "../../../templates/props/AutoMovieArchetypeStageFittedCarrier";
import { STAGE_FITTED_CARRIER_REFERENCE } from "./STAGE_FITTED_CARRIER_REFERENCE";

export const STAGE_FITTED_CARRIER_PUBLIC_REFERENCE: Readonly<Partial<Record<AutoMovieArchetypeStageFittedCarrier.Dimension, number>>> = {
  ...STAGE_FITTED_CARRIER_REFERENCE,
  display: 1.16,
  mass: 0.25,
};
