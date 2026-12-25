import type { AutoMovieArchetypeWashingMachine } from "../../models/architecture/interior/AutoMovieArchetypeWashingMachine";

/**
 * The build of a washing machine, an estimate but for the door's opening. A
 * real drum's sheet is thinner.
 *
 * @reference Bosch, WAN28255GB specification sheet,
 *   https://media3.bosch-home.com/Documents/specsheet/en-GB/WAN28255GB.pdf: the
 *   door's 160 degrees.
 */
export const WASHER_BUILD: AutoMovieArchetypeWashingMachine.IBuild = {
  panel: 0.15,
  door: 0.05,
  swing: 160,
  lip: 0.03,
  sheet: 0.003,
  gap: 0.006,
  shaft: 0.02,
  handle: { length: 0.1, radius: 0.01, inset: 0.04 },
  dial: {
    radius: 0.03,
    length: 0.03,
    inset: 0.1,
    turn: 180,
    mark: { width: 1 / 6, height: 1, depth: 0.001 },
  },
};
