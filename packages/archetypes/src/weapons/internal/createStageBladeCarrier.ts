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
    const v: typeof AutoMovieEngineVector3.create =
      AutoMovieEngineVector3.create;
    const length: number = d.length!;
    const throat: number = HolsterRecipe.THROAT;
    const thick: number = d.thickness! + HolsterRecipe.THROAT_LIP;
    builder.box(
      "body",
      v(d.thickness!, length - throat, d.width!),
      v(0, (length - throat) / 2, 0),
      { color: "#4a3426" },
    );
    builder.box(
      "throat",
      v(thick, throat, d.width! + HolsterRecipe.THROAT_LIP),
      v(0, length - throat / 2, 0),
      { color: "#8a8d91" },
    );
    builder.affordance({
      id: "mouth",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(v(0, length, 0)),
      extent: null,
    });
    builder.affordance({
      id: "belt",
      kind: "hook",
      frame: StageCarrierConstruction.facingWearer(
        v(-thick / 2, length - throat / 2, 0),
      ),
      extent: null,
    });
  });
}
