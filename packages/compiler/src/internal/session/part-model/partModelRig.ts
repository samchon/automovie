import type { IAutoMovieGeometryPartCompiled } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IMadeRig } from "../../rig-reading/IMadeRig";
import type { IModelSource } from "../../rig-reading/IModelSource";
import { modelRig } from "../../rig-reading/modelRig";

/**
 * Map a compiled part-model record into the shared `IModelSource` contract and build
 * its rig through `modelRig` (preserving declared rolling bands, link inertia and sites).
 */
export function partModelRig(
  compiled: IAutoMovieGeometryPartCompiled,
): IAutoMovieStagingResult<IMadeRig, IMadeRig> {
  const source: IModelSource = {
    id: compiled.id,
    joints: compiled.joints,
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
    substances: {},
    frictions: {},
    entity: null,
    drag: null,
    outcome: null,
    restitution: null,
    statedRig: compiled.statedRig,
    bands: compiled.bands,
  };
  return modelRig(source);
}
