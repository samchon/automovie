import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeStageBladeCarrier } from "../AutoMovieArchetypeStageBladeCarrier";
import { HolsterRecipe } from "./HolsterRecipe";
import { StageCarrierConstruction } from "./StageCarrierConstruction";

/*
 * Worn blade carrier silhouette.
 *
 * The classic digitized sheath forms stand upright from the base, with a
 * visible throat and wearer-facing hook. Both share legacy opening placement.
 * Parameter params: The scene id, optional display dimensions and this carrier's
 * own fit options.
 * Parameter seed: Uses the original named draw session to resolve omitted settings.
 * Returns: The digital model and its authored contact frames.
 * For inputs the selected catalogue profile
 * cannot use.
 */
export function createStageBladeCarrier(
  params: AutoMovieArchetypeStageBladeCarrier.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStageBladeCarrier.Affordance,
  AutoMovieArchetypeStageBladeCarrier.Dimension
> {
  const kind: AutoMovieArchetypeStageBladeCarrier.Kind = params.kind;
  return StageCarrierConstruction(kind, params, seed, (builder, d) => {
    const length: number = d.length!;
    const thick: number = d.thickness! + HolsterRecipe.THROAT_LIP;
    builder.box(
      "body",
      AutoMovieEngineVector3.create(
        d.thickness!,
        length - HolsterRecipe.THROAT,
        d.width!,
      ),
      AutoMovieEngineVector3.create(0, (length - HolsterRecipe.THROAT) / 2, 0),
      { color: "#4a3426" },
    );
    builder.box(
      "throat",
      AutoMovieEngineVector3.create(
        thick,
        HolsterRecipe.THROAT,
        d.width! + HolsterRecipe.THROAT_LIP,
      ),
      AutoMovieEngineVector3.create(0, length - HolsterRecipe.THROAT / 2, 0),
      { color: "#8a8d91" },
    );
    builder.affordance({
      id: "mouth",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, length, 0),
      ),
      extent: null,
    });
    builder.affordance({
      id: "belt",
      kind: "hook",
      frame: StageCarrierConstruction.facingWearer(
        AutoMovieEngineVector3.create(
          -thick / 2,
          length - HolsterRecipe.THROAT / 2,
          0,
        ),
      ),
      extent: null,
    });
  });
}
