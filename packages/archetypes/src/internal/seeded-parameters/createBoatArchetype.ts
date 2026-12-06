import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBoat } from "../../vehicles/AutoMovieArchetypeBoat";
import { BOAT_MODELS } from "../watercraft-geometry/BOAT_MODELS";
import { createCanoeArchetype } from "../watercraft-geometry/createCanoeArchetype";
import { createPullingBoatArchetype } from "../watercraft-geometry/createPullingBoatArchetype";
import { createRowboatArchetype } from "../watercraft-geometry/createRowboatArchetype";
import { admitVariantOption } from "./admitVariantOption";
import { ownArchetypeRecordKeys } from "./ownArchetypeRecordKeys";

/** Build the selected open boat and its named contacts. */
export function createBoatArchetype(
  params: AutoMovieArchetypeBoat.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBoat.Affordance,
  AutoMovieArchetypeBoat.Dimension
> {
  const kind: AutoMovieArchetypeBoat.Kind = params.kind;
  // The selected producer validates its options from the saved parameter union.
  // The saved input spans every variant, so each variant narrows its own kind
  // and model against the hulls it reads before it draws.
  const variants: Readonly<
    Record<
      AutoMovieArchetypeBoat.Kind,
      (
        params: AutoMovieArchetypeBoat.IParams,
        seed?: number,
      ) => AutoMovieArchetype<
        AutoMovieArchetypeBoat.Affordance,
        AutoMovieArchetypeBoat.Dimension
      >
    >
  > = {
    rowboat: (p, s) =>
      createRowboatArchetype(
        {
          ...p,
          model: admitVariantOption(
            "boat",
            "model",
            p.model,
            ownArchetypeRecordKeys(BOAT_MODELS.hulls.rowboat),
          ),
        },
        s,
      ),
    canoe: (p, s) =>
      createCanoeArchetype(
        {
          ...p,
          model: admitVariantOption(
            "boat",
            "model",
            p.model,
            ownArchetypeRecordKeys(BOAT_MODELS.hulls.canoe),
          ),
        },
        s,
      ),
    launch: ({ model: _model, ...rest }, s) =>
      createPullingBoatArchetype(rest, s),
  };
  return variants[kind](params, seed);
}
