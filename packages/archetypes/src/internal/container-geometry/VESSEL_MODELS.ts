import type { IVesselInputs } from "./IVesselInputs";


/**
 * Recorded ceramic bowl and glass ashtray sizes and masses. The IKEA 365+ mass
 * is its packed weight.
 *
 * @reference [IKEA 365+ Bowl](https://www.ikea.com/gb/en/p/ikea-365-bowl-rounded-sides-white-20278351/):
 *   `ikea365` bowl diameter, height and packed mass
 * @reference [Thomas Sunny Day 18 cm Bowl](https://www.thomas-porzellan.de/en-de/bowl-18-cm/10850-408547-13388.html):
 *   `sunnyDay18` bowl dimensions and mass
 * @reference [Thomas Sunny Day Cereal Bowl](https://www.thomas-porzellan.de/en-de/cereal-bowl/10850-408530-15456.html):
 *   `sunnyDayCereal` bowl dimensions and mass
 * @reference [Nachtmann Cigar Cuba Ashtray](https://www.galaxus.de/en/s14/product/nachtmann-cigar-cuba-ashtrays-10169053):
 *   `nachtmann` ashtray dimensions and mass
 * @reference [Harris Glass Ashtray](https://www.centrepointstores.com/sa/en/buy-harris-glass-ashtray/p/163634992):
 *   `harris` ashtray dimensions and mass
 */
export const VESSEL_MODELS = {
  bowl: {
    ikea365: { diameter: 0.16, height: 0.07, mass: 0.44 },
    sunnyDay18: { diameter: 0.166, height: 0.079, mass: 0.477 },
    sunnyDayCereal: { diameter: 0.122, height: 0.08, mass: 0.3 },
  },
  ashtray: {
    nachtmann: { diameter: 0.1, height: 0.03, mass: 0.258 },
    harris: { diameter: 0.168, height: 0.035, mass: 1.7 },
  },
} satisfies Readonly<
  Partial<
    Record<
      IVesselInputs.Kind,
      Readonly<
        Record<string, IVesselInputs.Figures>
      >
    >
  >
>;
