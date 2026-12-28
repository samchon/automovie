import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePetBowl } from "../../models/props/household/AutoMovieArchetypePetBowl";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { heldContents } from "../object-parts/heldContents";
import { openBoxPieces } from "../object-parts/openBoxPieces";
import { ownSizes } from "../object-parts/ownSizes";
import { painted } from "../object-parts/painted";
import { pouredStreams } from "../object-parts/pouredStreams";
import { product } from "../object-parts/product";
import { PET_BOWL_COLORS } from "../pet-bowl/PET_BOWL_COLORS";

type Measure = IObjectPart.Measure;

/** Dry food as it lies, kilograms per cubic metre, and the greatest slope it keeps, degrees. Estimated. */
const DRY = { density: 400, repose: 35 } as const;

/** An open bag of film, its label toward `+Z`, with dry food in it. */
export function declareFoodBagPart(
  params: AutoMovieArchetypePetBowl.IFoodBagPartParams,
  reference: AutoMovieArchetypePetBowl.IReference["foodBag"],
): IAutoMoviePartAssembly {
  const { fill: _fill, ...empty } = reference;
  const { size, kg } = ownSizes(empty, params);
  const share: number =
    params.filled ?? reference.fill / (reference.bagHeight - reference.wallThickness);
  const colors = { ...PET_BOWL_COLORS.foodBag, ...params.colors };
  const { bagWidth: width, bagDepth: depth, bagHeight: height, wallThickness: wall } = size;
  const within = (whole: Measure): Measure => difference<string>(whole, scaled<string>(2, wall));
  const rise: Measure = difference<string>(height, wall);
  const middle: Measure = sum<string>(wall, scaled<string>(0.5, rise));
  const room: IObjectPart.Point = [within(width), rise, within(depth)];
  const food = heldContents(
    {
      shape: { type: "box", width: room[0], height: rise, depth: room[2] },
      volume: product<string>(...room),
      at: [0, middle, 0],
    },
    { share, density: params.foodDensity ?? DRY.density, repose: params.repose ?? DRY.repose },
    { color: colors.food },
  );
  const falling =
    params.stream !== undefined
      ? pouredStreams(
          { color: colors.food, ...params.stream },
          { stream: { at: [0, height, scaled<string>(0.5, depth)], turn: OBJECT_TURNS.Y_TO_POS_Z } },
        )
      : undefined;
  return declareObjectPart({
    kg,
    pieces: {
      ...painted(openBoxPieces({ width, height, depth, wall }, { matter: "plastic" }), colors.bag),
      ...food.pieces,
      ...falling?.pieces,
    },
    sites: {
      bagGrip: {
        at: [scaled<string>(0.5, width), middle, 0],
        turn: BAR_LAYS["y+x"].site,
        surface: { type: "rectangle", width: rise, depth },
        matter: "plastic",
      },
      mouth: {
        at: [0, height, scaled<string>(0.5, difference<string>(depth, wall))],
        surface: { type: "span", length: width, radius: scaled<string>(0.5, wall) },
        matter: "plastic",
      },
      foodTop: {
        at: [0, sum<string>(wall, scaled<string>(share, rise)), 0],
        surface: { type: "rectangle", width: room[0], depth: room[2] },
        matter: "food",
      },
    },
    rig: { channels: [...food.channels, ...(falling?.channels ?? [])] },
    outputs: [...food.outputs, ...(falling?.outputs ?? [])],
  });
}
