import type { IAutoMovieModelProducts } from "@automovie/interface";

import type { IModelTables } from "./IModelTables";

const NONE: readonly (keyof IModelTables)[] = [];

const PROVIDER_TABLES_BY_DEMAND: Readonly<
  Partial<Record<keyof IAutoMovieModelProducts, readonly (keyof IModelTables)[]>>
> = {
  body: NONE,
  scene: NONE,
  fills: NONE,
  restExtent: NONE,
  surface: NONE,
  provenance: NONE,
  acoustic: NONE,
  entity: NONE,
  drivenParts: ["joints", "statedRig"],
  freedoms: ["joints", "statedRig"],
  jointMoment: ["joints", "statedRig", "moments"],
  jointResistance: ["joints", "statedRig", "moments", "affordances"],
  moment: ["moments"],
  restLinks: ["joints"],
  fixedParts: ["joints", "lines"],
  friction: ["frictions", "substances"],
  substances: ["substances", "solids"],
  features: ["features"],
  joints: ["joints"],
  solids: ["solids"],
  contacts: ["contacts"],
  sites: ["sites"],
  affordances: ["affordances"],
  convexCells: ["convexCells"],
  masses: ["masses"],
  moments: ["moments"],
  unweighed: ["unweighed"],
  properties: ["properties"],
  dimensions: ["dimensions"],
  statedRig: ["statedRig"],
  frictions: ["frictions"],
  yields: ["yields"],
  fractures: ["fractures"],
  lines: ["lines"],
  beams: ["beams"],
  drag: ["drag"],
  outcome: ["outcome"],
  restitution: ["restitution"],
};

/**
 * Return the minimal subset of provider `MODEL_TABLES` read when projecting a
 * derived product that the provider does not offer directly.
 */
export function providerTablesForDemand(
  type: keyof IAutoMovieModelProducts,
): readonly (keyof IModelTables)[] {
  return PROVIDER_TABLES_BY_DEMAND[type] ?? NONE;
}
