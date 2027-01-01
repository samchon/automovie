import { CARRY_BASKET_REFERENCE } from "./CARRY_BASKET_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCarryBasket } from "../../../../templates/props/AutoMovieArchetypeCarryBasket";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { roundedBox } from "../detail-forms/roundedBox";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { barHandle } from "../object-parts/barHandle";
import { boxSites } from "../object-parts/boxSites";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { openBoxPieces } from "../object-parts/openBoxPieces";
import { ownSizes } from "../object-parts/ownSizes";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { BASKET_MODELS } from "../tableware-geometry/BASKET_MODELS";

/** An open basket under one handle that turns down to its side. */
export function declareCarryBasketPart(
  params: AutoMovieArchetypeCarryBasket.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeCarryBasket.REFERENCE = CARRY_BASKET_REFERENCE;
  const matter: IObjectPart.Matter = params.matter ?? "steel";
  const model = params.model ?? "risatorp25";
  const { size, kg } = ownSizes(
    {
      ...BASKET_MODELS[model === "specimen" ? "risatorp25" : model],
      ...reference,
    },
    params,
    // The reference mass is that of the small published basket.
    [params.matter, model === "risatorp25" ? undefined : model],
  );
  const { width, height, depth, wall, grip } = size;
  const box = { width, height, depth, wall };
  const handle = barHandle("bail", {
    lay: "z+y",
    at: [0, height, 0],
    length: sum<string>(depth, scaled<string>(2, grip)),
    radius: scaled<string>(0.5, grip),
    stand: size.clearance,
    matter: "wood",
    on: "fold",
  });
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        ...openBoxPieces(box, { matter, ...(matter === "steel" ? { kgPerM3: MESH } : {}) }),
        ...handle.pieces,
      },
      [
        [/^bailBar$/, ROUND_DRESSES.contouredGrip],
        [/^bailPost/, ROUND_DRESSES.bar],
        [/^floor$/, roundedBox(0.3)],
        [/^(?:front|back|left|right)$/, roundedBox(0.4)],
      ],
    ),
    moves: {
      fold: {
        type: "hinge",
        at: [0, height, 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        range: [0, params.fold ?? FOLD],
      },
    },
    sites: { ...boxSites(box, matter), grip: handle.site },
  });
}

/** How far the handle turns down, degrees, before it lies on the rim. An estimate. */
const FOLD = 80;

/** Kilograms per cubic metre of a wire mesh over the depth of its wall, an estimate. */
const MESH = 160;
