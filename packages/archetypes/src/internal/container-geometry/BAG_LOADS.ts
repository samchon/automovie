import type { AutoMovieArchetypeBag } from "../../props/container/AutoMovieArchetypeBag";
import { BAG_HSE_CLOSE_LOAD } from "./BAG_HSE_CLOSE_LOAD";

/**
 * The greatest load each kind may carry, kilograms: HSE's 16 kg for a load held
 * close below the elbow by a woman (INDG143, Figure 1,
 * https://www.hse.gov.uk/pubns/indg143.pdf) for a carried bag, case or toolbox,
 * and for a suitcase IATA's 32 kg piece limit
 * (https://www.iata.org/en/programs/ops-infra/baggage/passenger-baggage-rules/)
 * less the heaviest empty case of 4.3 kg.
 */
export const BAG_LOADS: Readonly<Record<AutoMovieArchetypeBag.Kind, number>> = {
  tote: BAG_HSE_CLOSE_LOAD,
  backpack: BAG_HSE_CLOSE_LOAD,
  suitcase: 32 - 4.3,
  briefcase: BAG_HSE_CLOSE_LOAD,
  toolbox: BAG_HSE_CLOSE_LOAD,
  handbag: BAG_HSE_CLOSE_LOAD,
  duffel: BAG_HSE_CLOSE_LOAD,
};
