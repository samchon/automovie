import type { IAutoMovieGeometryPartCompiled } from "@automovie/geometry";
import type {
  IAutoMovieModelProducts,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMadeRig } from "../../rig-reading/IMadeRig";
import type { IModelSource } from "../../rig-reading/IModelSource";
import { modelRig } from "../../rig-reading/modelRig";

/**
 * Map a compiled part-model record into the shared `IModelSource` contract and build
 * its rig through `modelRig` (preserving declared rolling bands, link inertia, sites
 * and joint limits). The coordinates of the rig have the numbers that the declaration gives them.
 */
export function partModelRig(
  compiled: IAutoMovieGeometryPartCompiled,
): IAutoMovieStagingResult<IMadeRig, IMadeRig> {
  const joints: readonly IAutoMovieModelProducts.IJoint[] = compiled.joints.map(
    (joint): IAutoMovieModelProducts.IJoint => {
      const home: number = compiled.jointHomes[joint.id] ?? 0;
      if (home === 0) return joint;
      return {
        ...joint,
        axes: joint.axes.map((axis) => ({
          ...axis,
          range:
            axis.range === null
              ? null
              : ([axis.range[0] - home, axis.range[1] - home] as const),
        })),
      };
    },
  );
  const source: IModelSource = {
    id: compiled.id,
    joints,
    solids: compiled.solids,
    affordances: compiled.model.affordances,
    contacts: compiled.contacts,
    masses: compiled.masses,
    moments: compiled.moments,
    unweighed: compiled.unweighed,
    fills: [],
    fixedParts: compiled.fixedParts,
    features: compiled.features,
    lines: [],
    beams: {},
    yields: {},
    substances: compiled.substances,
    frictions: {},
    entity: null,
    drag: null,
    outcome: null,
    restitution: null,
    statedRig: compiled.statedRig,
    homes: compiled.jointHomes,
    bands: compiled.bands,
  };
  return modelRig(source);
}
