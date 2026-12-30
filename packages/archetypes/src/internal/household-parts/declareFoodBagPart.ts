import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePetBowl } from "../../models/props/household/AutoMovieArchetypePetBowl";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sewnWalls } from "../container-parts/sewnWalls";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { heldContents } from "../object-parts/heldContents";
import { openBoxPieces } from "../object-parts/openBoxPieces";
import { ownSizes } from "../object-parts/ownSizes";
import { painted } from "../object-parts/painted";
import { pouredStreams } from "../object-parts/pouredStreams";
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
  const share: Measure = params.filled ?? {
    operator: "/",
    left: reference.fill,
    right: difference<string>(reference.bagHeight, reference.wallThickness),
  };
  const colors = { ...PET_BOWL_COLORS.foodBag, ...params.colors };
  const { bagWidth: width, bagDepth: depth, bagHeight: height, wallThickness: wall } = size;
  const within = (whole: Measure): Measure => difference<string>(whole, scaled<string>(2, wall));
  const rise: Measure = difference<string>(height, wall);
  const middle: Measure = sum<string>(wall, scaled<string>(0.5, rise));
  const room: IObjectPart.Point = [within(width), rise, within(depth)];
  const fill: Measure = { operator: "*", left: share, right: rise };
  const density: number = params.foodDensity ?? DRY.density;
  const food = params.squeeze === undefined ? heldContents(
    {
      shape: { type: "box", width: room[0], height: rise, depth: room[2] },
      at: [0, middle, 0],
    },
    { share, density, repose: params.repose ?? DRY.repose },
    { color: colors.food },
  ) : undefined;
  const walls = sewnWalls(openBoxPieces({ width, height, depth, wall }, { matter: "plastic" }), params.sheet);
  const falling =
    params.stream !== undefined
      ? pouredStreams(
          { color: colors.food, ...params.stream },
          { stream: { at: [0, height, scaled<string>(0.5, depth)], turn: OBJECT_TURNS.Y_TO_POS_Z } },
        )
      : undefined;
  // Only the film shares the empty bag's mass. Packed food weighs by volume.
  const bag = painted(walls, colors.bag);
  return declareObjectPart({
    ...(food === undefined
      ? { components: { bag: { part: declareObjectPart({ kg, pieces: bag }) } } }
      : { kg }),
    pieces: {
      ...(food === undefined ? {} : bag),
      ...(food?.pieces ?? (params.filled === 0 ? {} : {
        contents: boxPiece([room[0], fill, room[2]], {
          at: [0, sum<string>(wall, scaled<string>(0.5, fill)), 0],
          matter: "food",
          color: colors.food,
          kgPerM3: { absolute: density },
          yields: params.squeeze,
        }),
      })),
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
        at: [0, sum<string>(wall, fill), 0],
        surface: { type: "rectangle", width: room[0], depth: room[2] },
        matter: "food",
      },
    },
    rig: { channels: [...(food?.channels ?? []), ...(falling?.channels ?? [])] },
    outputs: [...(food?.outputs ?? []), ...(falling?.outputs ?? [])],
  });
}
