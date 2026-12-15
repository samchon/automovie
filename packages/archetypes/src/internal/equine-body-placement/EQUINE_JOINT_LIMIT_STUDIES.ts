import type { AutoMovieArchetypeEquineJointLimits } from "../../animals/equine/AutoMovieArchetypeEquineJointLimits";

/**
 * Primary acquisition conditions; source tables supply aggregate observations
 * only.
 */
export const EQUINE_JOINT_LIMIT_STUDIES: Readonly<
  Record<
    "fore" | "hind" | "goniometry",
    AutoMovieArchetypeEquineJointLimits.IStudy
  >
> = {
  fore: {
    doi: "10.3389/fvets.2021.752375",
    table: "Table 3",
    cohort:
      "11 sound elite endurance horses; 7 geldings/4 mares; age 13.8 +/- 3.2 years; mass 427 +/- 41.1 kg",
    side: "left forelimb",
    sedation: "not reported",
    acquisition:
      "2D skin-marker video; two trained handlers, three repetitions each; static overground passive mobilization",
    limitation:
      "Elbow extension may be underestimated by cooperation. Means and SDs do not establish population bounds.",
  },
  hind: {
    doi: "10.3389/fvets.2021.761500",
    table: "Table 3",
    cohort:
      "11 sound elite Arabian endurance horses; 7 geldings/4 mares; age 13.8 +/- 3.2 years; mass 427 +/- 41.1 kg",
    side: "left hindlimb",
    sedation: "not reported",
    acquisition:
      "2D skin-marker video; two trained handlers, three repetitions; safe passive mobilization without discomfort or loss of balance",
    limitation:
      "Table caption: stifle n=8, tarsus/fetlock n=9; text: nine horses underwent mobilization. Stifle extension text says 141.5; table says 141.4. ROM is retained as reported. Swimming produced more stifle flexion than passive mobilization.",
  },
  goniometry: {
    doi: "10.3415/VCOT-15-11-0182",
    table: "Table 1, goniometric measurements",
    cohort:
      "17 sound Quarter Horses, Thoroughbreds and Tennessee Walking Horses; age 4-19 years; height 139.7-157.5 cm; no radiographic osteoarthritis",
    side: "randomly selected; 12 right limbs, 5 left limbs",
    sedation: "detomidine HCl; article reports 0.2-0.4 micrograms/kg IV",
    acquisition:
      "Three blinded investigators, triplicate plastic goniometry; lifted maximal passive flexion and square full-weight standing extension",
    limitation:
      "Extension is standing posture, not forced maximal extension. Normal sedated light-breed cohort; no universal breed or subject bounds. ROM not reported in Table 1.",
  },
};
