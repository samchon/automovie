import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeFishingRod } from "../../models/props/tool/AutoMovieArchetypeFishingRod";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bendingRod } from "../object-parts/bendingRod";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { fitHandle } from "../object-parts/fitHandle";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";

/** An estimated blank and the hold that the CCOHS recommends, metres. */
const DETAIL = { gripLength: 0.12, blankDiameter: 0.006 } as const;

/** Links of the blank, and the turn of each at the greatest bend, degrees; an estimate. */
const BEND = { links: 4, most: 30 } as const;

/** A fishing rod on its butt, whose blank bends toward `+Z` and back. */
export function declareFishingRodPart(
  params: AutoMovieArchetypeFishingRod.IPartParams,
  models: typeof AutoMovieArchetypeFishingRod.MODELS,
  reference: typeof AutoMovieArchetypeFishingRod.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    { ...models[params.model ?? "NJX702MLFS"], ...reference, ...DETAIL } as Readonly<
      Record<"length" | "mass" | "shaftDiameter" | keyof typeof DETAIL, number>
    >,
    params,
    [params.handle],
  );
  const { length, gripLength } = size;
  const radius: IObjectPart.Measure = scaled<string>(0.5, size.shaftDiameter);
  const middle: IObjectPart.Point = [0, scaled<string>(0.5, gripLength), 0];
  const free: IObjectPart.Measure = difference<string>(length, gripLength);
  const blank = bendingRod("bend", {
    stations: Array.from({ length: BEND.links + 1 }, (_, index) => ({
      y: sum<string>(gripLength, scaled<string>(quotient<string>(index, BEND.links), free)),
      radius: scaled<string>(0.5, size.blankDiameter),
    })),
    bend: { most: params.bend ?? BEND.most, bothWays: true },
    about: OBJECT_TURNS.Y_TO_POS_X_ROLL,
    more: { matter: "plastic", kgPerM3: MATERIAL_DENSITIES.epoxyGlassFibre },
  });
  const handle = fitHandle(
    params.handle,
    { at: [0, gripLength, 0], turn: OBJECT_TURNS.Y_TO_NEG_Y },
    {
      pieces: {
        handle: rodPiece(radius, gripLength, {
          matter: "wood",
          kgPerM3: MATERIAL_DENSITIES.cork,
          at: middle,
        }),
      },
      sites: { grip: bodyGrip(middle, "y-z", gripLength, radius, { matter: "wood" }) },
    },
  );
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      { ...blank.pieces, ...handle.pieces },
      [
        [/^handle$/, ROUND_DRESSES.contouredGrip],
        [/./, ROUND_DRESSES.bar],
      ],
    ),
    components: handle.components,
    moves: blank.moves,
    sites: {
      tip: {
        ...blank.carriers.at(-1),
        at: [0, length, 0],
        surface: { type: "point" },
        matter: "plastic",
      },
      ...handle.sites,
    },
    rig: { couplings: blank.couplings },
  });
}
