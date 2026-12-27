import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";

/**
 * The density of each contact material that an object is made of, kilograms per cubic metre.
 *
 * A contact material covers several substances, so each takes a common one of household
 * things. Fabric is a loose weave with half the density of its fibre, an estimate.
 */
export const MATTER_DENSITIES = {
  aluminium: MATERIAL_DENSITIES.aluminium,
  ceramic: MATERIAL_DENSITIES.porcelain,
  concrete: MATERIAL_DENSITIES.concrete,
  fabric: MATERIAL_DENSITIES.polyester / 2,
  foam: MATERIAL_DENSITIES.polyurethaneFoam,
  glass: MATERIAL_DENSITIES.glass,
  iron: MATERIAL_DENSITIES.castIron,
  lead: MATERIAL_DENSITIES.lead,
  leather: MATERIAL_DENSITIES.leather,
  paper: MATERIAL_DENSITIES.cardboard,
  plastic: MATERIAL_DENSITIES.polypropylene,
  rubber: MATERIAL_DENSITIES.rubber,
  steel: MATERIAL_DENSITIES.steel,
  stone: MATERIAL_DENSITIES.granite,
  wood: MATERIAL_DENSITIES.beech,
} as const satisfies Readonly<Record<string, number>>;
