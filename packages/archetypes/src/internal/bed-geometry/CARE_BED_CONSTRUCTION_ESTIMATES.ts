import type { ICareBedConstructionEstimates } from "./ICareBedConstructionEstimates";

/*
 * How createBed builds the beds of care and of children: a hospital bed,
 * a crib and a bunk bed, each with its head toward `-Z` as every bed of the
 * producer has it.
 */
/**
 * The construction sizes no source read gives, metres, each an estimate no
 * act reads and no band declares: `slat`, a crib slat's diameter; `bar`, a
 * top rail's or guardrail's diameter; `post`, a corner post's side; `base`,
 * the depth of the frame under a mattress.
 */
export const CARE_BED_CONSTRUCTION_ESTIMATES: Readonly<ICareBedConstructionEstimates> = {
  slat: 0.02,
  bar: 0.03,
  post: 0.05,
  base: 0.03,
};
