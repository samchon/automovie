import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import type { IHumanMasterLodFaceSpec } from "./IHumanMasterLodFaceSpec";
import type { IHumanMasterLodGrid } from "./IHumanMasterLodGrid";

/**
 * Expand regional human display-grid budgets onto every body owner name,
 * pairing every bilateral region with an identical entry for its `.mirror`
 * twin so the resulting master topology preserves exact bilateral symmetry.
 *
 * @param spec Regional display-grid budgets.
 * @param fingers Positive-side finger owner names (e.g. `finger.thumb`).
 * @param toes Positive-side toe owner names (e.g. `toe.big`).
 * @returns Owner budgets for serialization before the port loops are evaluated.
 */
export function buildHumanMasterLodGrid(
  spec: IHumanMasterLodFaceSpec,
  fingers: readonly string[],
  toes: readonly string[],
): Map<string, IHumanMasterLodGrid> {
  const map: Map<string, IHumanMasterLodGrid> = new Map();
  function bilateral(
    name: string,
    grid: IAutoMovieConstructionRealization.IFaceGrid,
  ): void {
    map.set(name, grid);
    map.set(`${name}.mirror`, grid);
  }
  map.set("trunk", spec.trunk);
  bilateral("arm", spec.arm);
  bilateral("hand", spec.hand);
  bilateral("leg", spec.leg);
  for (const finger of fingers) bilateral(finger, spec.finger);
  for (const toe of toes) bilateral(toe, spec.toe);
  bilateral("auricle", spec.ear);
  bilateral("breast", spec.breast);
  map.set("nose", spec.nose);
  bilateral("nostril", spec.nostril);
  map.set("mouth.sac", spec.mouthSac);
  bilateral("eye.pocket", spec.eyePocket);
  return map;
}
