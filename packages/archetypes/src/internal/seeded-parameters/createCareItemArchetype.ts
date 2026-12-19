import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { AutoMovieArchetypeCareItem } from "../../models/props/equipment/AutoMovieArchetypeCareItem";
import { createCombArchetype } from "../handheld-accessories/createCombArchetype";
import { createLipstickArchetype } from "../handheld-accessories/createLipstickArchetype";
import { createShavingRazorArchetype } from "../handheld-accessories/createShavingRazorArchetype";
import { createSqueezeTubeArchetype } from "../handheld-accessories/createSqueezeTubeArchetype";
import { createTissueArchetype } from "../handheld-accessories/createTissueArchetype";
import { createToothbrushArchetype } from "../handheld-accessories/createToothbrushArchetype";
import { refuseArchetypeVariant } from "./refuseArchetypeVariant";

/** Build the personal-care prop selected by a saved recipe. */
export function createCareItemArchetype(
  params: AutoMovieArchetypeCareItem.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCareItem.Affordance,
  AutoMovieArchetypeCareItem.Dimension
> {
  const kind: AutoMovieArchetypeCareItem.Kind = params.kind;
  if (!Object.hasOwn(PRODUCERS, kind))
    return refuseArchetypeVariant("careItem", "kind", kind, PRODUCERS);
  return PRODUCERS[kind](params, seed);
}

const PRODUCERS: Readonly<Record<
  AutoMovieArchetypeCareItem.Kind,
  (
    params: AutoMovieArchetypeCareItem.IParams,
    seed?: number,
  ) => AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeCareItem.Affordance,
    AutoMovieArchetypeCareItem.Dimension
  >
>> = {
  tissue: ({ model: _model, ...params }, seed) =>
    createTissueArchetype(params, seed),
  comb: ({ model: _model, ...params }, seed) =>
    createCombArchetype(params, seed),
  toothbrush: ({ model: _model, ...params }, seed) =>
    createToothbrushArchetype(params, seed),
  tube: createSqueezeTubeArchetype,
  razor: createShavingRazorArchetype,
  lipstick: ({ model: _model, ...params }, seed) =>
    createLipstickArchetype(params, seed),
};
