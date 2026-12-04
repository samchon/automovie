import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeMoldedCrate } from "../../../props/AutoMovieArchetypeMoldedCrate";
import { AutoMovieArchetypePlankCoffer } from "../../../props/AutoMovieArchetypePlankCoffer";
import { AutoMovieArchetypeScenicBasket } from "../../../props/AutoMovieArchetypeScenicBasket";
import { scenicPod } from "../ScenicContainerConstruction";

import type { IParams } from "./IParams";
import type { Affordance } from "./Affordance";
import type { Dimension } from "./Dimension";
import type { Kind } from "./Kind";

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
  params: IParams,
  seed?: number,
): AutoMovieArchetype<
  Affordance,
  Dimension
> {
  const kind: Kind = params.kind;
  if (kind === "cargoPod")
    return scenicPod(params, seed);

  // Saved inputs are a wider record. The selected producer checks them with its own draw.
  // The saved input spans every variant, so each variant narrows its own kind
  // and model against the lists it makes before it draws.
  const variants: Readonly<
    Record<
      Exclude<Kind, "cargoPod">,
      (
        params: IParams,
        seed?: number,
      ) => AutoMovieArchetype<
        Affordance,
        Dimension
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
