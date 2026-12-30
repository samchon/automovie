import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeServingTray } from "../../models/props/household/AutoMovieArchetypeServingTray";
import { scaled } from "../authored-measures/scaled";
import { roundedBox } from "../detail-forms/roundedBox";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { boxSites } from "../object-parts/boxSites";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { openBoxPieces } from "../object-parts/openBoxPieces";
import { ownSizes } from "../object-parts/ownSizes";
import { painted } from "../object-parts/painted";
import { catalogueAssembly } from "../part-templates/mechanism/catalogueAssembly";
import { dressPieces } from "../stage-prop-parts/dressPieces";

/** What each recorded tray is made of. */
const MATTERS = {
  smorling: "wood",
  grilltider: "steel",
  smula: "plastic",
} as const satisfies Readonly<Record<string, IObjectPart.Matter>>;

/** A low tray held by its end walls or carried on a flat hand. */
export function declareServingTrayPart(
  params: AutoMovieArchetypeServingTray.IPartParams,
  models: typeof AutoMovieArchetypeServingTray.MODELS,
  reference: typeof AutoMovieArchetypeServingTray.REFERENCE,
): IAutoMoviePartAssembly {
  return catalogueAssembly("servingTray", params.model ?? "smorling", models, (model) =>
    tray(params, model, models[model], reference));
}

function tray(
  params: AutoMovieArchetypeServingTray.IPartParams,
  model: keyof typeof MATTERS,
  figures: AutoMovieArchetypeServingTray.Figures,
  reference: typeof AutoMovieArchetypeServingTray.REFERENCE,
): IAutoMoviePartAssembly {
  const matter: IObjectPart.Matter = params.matter ?? MATTERS[model];
  const { size, kg } = ownSizes(
    { ...reference, ...figures } as Readonly<
      Record<AutoMovieArchetypeServingTray.Dimension, number>
    >,
    params,
    [params.matter],
  );
  const { width, height, depth } = size;
  const { rest: push, inside, mouth } = boxSites(size, matter);
  const end = (side: 1 | -1): IObjectPart.ISite => ({
    at: [scaled<string>(scaled<never>(0.5, side), width), scaled<string>(0.5, height), 0],
    turn: BAR_LAYS[side > 0 ? "z+x" : "z-x"].site,
    surface: { type: "rectangle", width: scaled<string>(0.6, depth), depth: height },
    matter,
  });
  return declareObjectPart({
    kg,
    pieces: dressPieces(painted(openBoxPieces(size, { matter }), params.color), [
      [/^floor$/, roundedBox(0.3)],
      [/^(?:front|back|left|right)$/, roundedBox(0.4)],
    ]),
    sites: {
      inside,
      mouth,
      push,
      // A glass stands here.
      rest: { ...inside, surface: { type: "point" } },
      leftGrip: end(1),
      rightGrip: end(-1),
    },
  });
}
