import type { IAutoMovieGeometryPartCompiled } from "@automovie/geometry";
import type {
  IAutoMovieModelProducts,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMadeRig } from "./IMadeRig";
import { modelRig } from "./modelRig";

/**
 * Make the rig of a compiled part model from the same products as that of any other model, with
 * its declared rolling bands. The coordinates of the rig have the numbers that the declaration
 * gives them.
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
  return modelRig({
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
    yields: compiled.model.yields,
    substances: compiled.substances,
    frictions: compiled.model.frictions,
    entity: null,
    drag: compiled.model.drag,
    outcome: compiled.model.contact,
    restitution: compiled.model.restitution,
    statedRig: compiled.statedRig,
    homes: compiled.jointHomes,
    bands: compiled.bands,
  });
}
