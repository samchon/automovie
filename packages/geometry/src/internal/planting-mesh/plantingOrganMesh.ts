import type {
  IAutoMovieMesh,
  IAutoMoviePlantingGrownOrgan,
} from "@automovie/interface";

import { PLANTING_BLADE } from "./PLANTING_BLADE";

/** The mesh that an organ is drawn and measured with. */
export function plantingOrganMesh(
  organ: Pick<IAutoMoviePlantingGrownOrgan, "mesh">,
): IAutoMovieMesh {
  return organ.mesh ?? PLANTING_BLADE;
}
