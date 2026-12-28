import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { SHAKER_COLOR } from "../bar-hospitality/SHAKER_COLOR";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { turnedWall } from "../detail-forms/turnedWall";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { pouredStreams } from "../object-parts/pouredStreams";
import { product } from "../object-parts/product";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { vesselPiece } from "../object-parts/vesselPiece";

type Measure = IObjectPart.Measure;

/** An uncapped shaker on its tin, its strainer plate across the foot of its neck. */
export function declareCocktailShakerPart(
  params: AutoMovieArchetypeBarHospitality.IShakerPartParams,
  reference: AutoMovieArchetypeBarHospitality.IReference["cocktailShaker"],
  stock: AutoMovieArchetypeBarHospitality.IShakerBuild,
): IAutoMoviePartAssembly {
  const build = { ...stock, ...params.build };
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const { tinHeight: height, wallThickness: wall, shoulderHeight: shoulder, neckHeight } = size;
  const base: Measure = scaled<string>(0.5, size.baseDiameter);
  const tin: Measure = scaled<string>(0.5, size.tinDiameter);
  const neck: Measure = scaled<string>(0.5, size.neckDiameter);
  const mouth: Measure = difference<string>(neck, wall);
  const top: Measure = sum<string>(height, shoulder);
  const rim: Measure = sum<string>(top, neckHeight);
  // The strainer half way up its shoulder.
  const waist: Measure = sum<string>(
    scaled<string>(1 - build.shoulderTurn, tin),
    scaled<string>(build.shoulderTurn, neck),
  );
  const steel = { matter: "steel", color: params.color ?? SHAKER_COLOR } as const;
  const station = (y: Measure, radius: Measure) => ({
    y,
    radius,
    bore: difference<string>(radius, wall),
  });
  const circle = (x: Measure, y: Measure, radius: Measure) => [
    { center: { x, y }, radii: { x: radius, y: radius }, from: 0, to: 360 },
  ];
  const holes: number =
    build.holeRows.length * build.holeRows.length * build.hole * build.hole;
  const drink =
    params.stream !== undefined
      ? pouredStreams(params.stream, {
          drink: { at: [0, rim, mouth], turn: OBJECT_TURNS.Y_TO_POS_Z },
        })
      : undefined;
  return declareObjectPart({
    kg,
    pieces: {
      tin: {
        ...vesselPiece([{ y: 0, radius: base }, { y: height, radius: tin }], wall, wall, steel),
        drawing: turnedWall<string>({ foot: base, rim: tin, wall, height }),
      },
      strainer: turnedPiece(
        [
          station(0, tin),
          station(scaled<string>(0.5, shoulder), waist),
          station(shoulder, neck),
        ],
        { ...steel, at: [0, height, 0] },
      ),
      strainerPlate: {
        ...steel,
        at: [0, sum<string>(top, scaled<string>(0.5, wall)), 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        shape: {
          type: "extrusion",
          outer: circle(0, 0, mouth),
          holes: build.holeRows.flatMap((x) =>
            build.holeRows.map((y) =>
              circle(
                scaled<string>(x, mouth),
                scaled<string>(y, mouth),
                scaled<string>(build.hole, mouth),
              ),
            ),
          ),
          depth: wall,
        },
        volume: product<string>(Math.PI * (1 - holes), mouth, mouth, wall),
      },
      neck: rodPiece(neck, neckHeight, {
        ...steel,
        bore: mouth,
        at: [0, sum<string>(top, scaled<string>(0.5, neckHeight)), 0],
        drawing: ROUND_DRESSES.easedRing,
      }),
      ...drink?.pieces,
    },
    sites: {
      tinGrip: bodyGrip(
        [0, scaled<string>(0.5, height), 0],
        "y+z",
        height,
        scaled<string>(0.5, sum<string>(base, tin)),
        { matter: "steel" },
      ),
      // The wall of the cap stands here, close round the neck.
      capSeat: {
        at: [0, top, 0],
        surface: {
          type: "round",
          radius: sum<string>(neck, scaled<string>(0.5, wall)),
          thickness: wall,
        },
        matter: "steel",
      },
      strainerTop: {
        at: [0, sum<string>(top, wall), 0],
        surface: { type: "round", radius: mouth },
        matter: "steel",
      },
      mouth: { at: [0, rim, 0], surface: { type: "round", radius: mouth } },
    },
    ...(drink !== undefined
      ? { rig: { channels: drink.channels }, outputs: drink.outputs }
      : {}),
  });
}
