import type { IAutoMovieModelProducts } from "@automovie/interface";

import type { IModelTables } from "./IModelTables";

const NONE: readonly (keyof IModelTables)[] = [];

/**
 * Return the minimal subset of provider `MODEL_TABLES` read when projecting a
 * derived product that the provider does not offer directly.
 */
export function providerTablesForDemand(
  type: keyof IAutoMovieModelProducts,
): readonly (keyof IModelTables)[] {
  switch (type) {
    case "body":
    case "scene":
    case "fills":
    case "restExtent":
    case "surface":
    case "provenance":
    case "acoustic":
    case "entity":
      return NONE;
    case "drivenParts":
    case "freedoms":
      return ["joints", "statedRig"];
    case "jointMoment":
      return ["joints", "statedRig", "moments"];
    case "jointResistance":
      return ["joints", "statedRig", "moments", "affordances"];
    case "moment":
      return ["moments"];
    case "restLinks":
      return ["joints"];
    case "fixedParts":
      return ["joints", "lines"];
    case "friction":
      return ["frictions", "substances"];
    case "substances":
      return ["substances", "solids"];
    case "features":
    case "joints":
    case "solids":
    case "contacts":
    case "sites":
    case "affordances":
    case "convexCells":
    case "masses":
    case "moments":
    case "unweighed":
    case "properties":
    case "dimensions":
    case "statedRig":
    case "frictions":
    case "yields":
    case "fractures":
    case "lines":
    case "beams":
    case "drag":
    case "outcome":
    case "restitution":
      return [type];
    default:
      return NONE;
  }
}
