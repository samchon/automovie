import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeMoldedCrate } from "../../props/AutoMovieArchetypeMoldedCrate";
import { AutoMovieArchetypePlankCoffer } from "../../props/AutoMovieArchetypePlankCoffer";
import { AutoMovieArchetypeScenicBasket } from "../../props/AutoMovieArchetypeScenicBasket";
import { scenicPodScenicContainerConstruction } from "./scenicPodScenicContainerConstruction";

import type { ICreateScenicContainerParams } from "./ICreateScenicContainerParams";
import type { CreateScenicContainerAffordance } from "./CreateScenicContainerAffordance";
import type { CreateScenicContainerDimension } from "./CreateScenicContainerDimension";
import type { CreateScenicContainerKind } from "./CreateScenicContainerKind";

/**
 * Replay a saved scenicContainer variant with the original dimensions,
 * identifier and model choices.
 *
 * A saved cargo pod keeps its original single top surface. The named
 * AutoMovieArchetypeCargoPod.create builds the same geometry and adds the bottom `mount`
 * for stacking, so the saved selector keeps the surface-only construction.
 * Parameter params: The historic selector and optional fixed settings in the
 * original units.
 * Parameter seed: Draws the omitted settings. Omit it for the original seedless
 * defaults.
 * Returns: The original generated model and its local contacts.
 * If the selector or any author setting is
 * outside its admitted range.
 */
export function createScenicContainer(
  params: ICreateScenicContainerParams,
  seed?: number,
): AutoMovieArchetype<
  CreateScenicContainerAffordance,
  CreateScenicContainerDimension
> {
  const kind: CreateScenicContainerKind = params.kind;
  if (kind === "cargoPod")
    return scenicPodScenicContainerConstruction(params, seed);

  // Saved inputs are a wider record. The selected producer checks them with its own draw.
  // The saved input spans every variant, so each variant narrows its own kind
  // and model against the lists it makes before it draws.
  const variants: Readonly<
    Record<
      Exclude<CreateScenicContainerKind, "cargoPod">,
      (
        params: ICreateScenicContainerParams,
        seed?: number,
      ) => AutoMovieArchetype<
        CreateScenicContainerAffordance,
        CreateScenicContainerDimension
      >
    >
  > = {
    coilBasket: (p, s) =>
      AutoMovieArchetypeScenicBasket.create({ ...p, kind: "coilBasket" }, s),
    woodenFishBasket: (p, s) =>
      AutoMovieArchetypeScenicBasket.create(
        { ...p, kind: "woodenFishBasket" },
        s,
      ),
    plankCoffer: (p, s) => AutoMovieArchetypePlankCoffer.create({ ...p }, s),
    moldedCrate: (p, s) => AutoMovieArchetypeMoldedCrate.create({ ...p }, s),
  };
  return variants[kind](params, seed);
}
