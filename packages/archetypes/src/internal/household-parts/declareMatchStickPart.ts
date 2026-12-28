import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { matchPieces } from "./matchPieces";

type Measure = IObjectPart.Measure;

/** A match along `+Z` on its head, its axis level. */
export function declareMatchStickPart(
  params: AutoMovieArchetypeTabletopSocialProps.IMatchStickPartParams,
  reference: (typeof AutoMovieArchetypeTabletopSocialProps.REFERENCE)["matchStick"],
  stock: typeof AutoMovieArchetypeTabletopSocialProps.HEAD,
): IAutoMoviePartAssembly {
  const profile = params.head ?? stock;
  const { size, kg } = ownSizes(reference, params, [params.head]);
  const { stickLength, stickWidth, headLength, headDiameter } = size;
  const axis: Measure = scaled<string>(0.5, headDiameter);
  return declareObjectPart({
    kg,
    pieces: matchPieces(size, profile, params.colors, [0, axis]),
    sites: {
      grip: bodyGrip(
        [0, axis, scaled<string>(-0.5, headLength)],
        "z+y",
        difference<string>(stickLength, headLength),
        scaled<string>(0.5, stickWidth),
        { matter: "wood" },
      ),
      head: {
        at: [0, axis, scaled<string>(0.5, stickLength)],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "round", radius: scaled<string>(profile.at(-1)!.out, axis) },
        matter: "wood",
      },
    },
  });
}
