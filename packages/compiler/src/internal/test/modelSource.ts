import type { IModelSource } from "../rig-reading/IModelSource";

/** The products of a model that has only what is given. */
export function modelSource(given: Partial<IModelSource>): IModelSource {
  return {
    id: "thing", joints: [], solids: {}, affordances: [], contacts: [], entity: null, restLinks: null, statedRig: null,
    masses: {}, moments: {}, unweighed: [], fills: [], fixedParts: [], features: [], lines: [], beams: {}, substances: {}, frictions: {}, yields: {},
    drag: null, outcome: null, restitution: null, ...given,
  };
}
