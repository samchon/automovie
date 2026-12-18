import type { IGarmentLevel } from "./IGarmentLevel";
import type { IGarmentTerm } from "./IGarmentTerm";

/** GarmentCode's `attachment_stiffness` in N/m. */
const ATTACHMENT: number = 1000;

/**
 * Springs that draw particles to horizontal planes.
 *
 * GarmentCode d449629979 (MIT), `pygarment/meshgen/garment.py`,
 * `_add_attachment_labels`, and `assets/Sim_props/default_sim_props.yaml`.
 *
 * @param square The squared interval of a step.
 */
export function holdGarmentLevels(
  positions: Float64Array,
  levels: readonly IGarmentLevel[],
  square: number,
): IGarmentTerm {
  const block: Float64Array = Float64Array.of(0, 0, 0, 0, square * ATTACHMENT, 0, 0, 0, 0);
  return {
    energy: (): number => levels.reduce((sum, { particle, height }) =>
      sum + square * ATTACHMENT / 2 * (positions[3 * particle + 1]! - height) ** 2, 0),
    force: (gradient): void => {
      for (const { particle, height } of levels)
        gradient[3 * particle + 1]! += square * ATTACHMENT * (positions[3 * particle + 1]! - height);
    },
    stiffen: (add): void => {
      for (const { particle } of levels) add(particle, particle, block);
    },
  };
}
