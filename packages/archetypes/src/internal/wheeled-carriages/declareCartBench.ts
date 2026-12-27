import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sitting } from "../contact-surfaces/sitting";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { declareFoldingHood } from "../vehicle-structures/declareFoldingHood";
import type { ICartBody } from "./ICartBody";
import type { ICartTerms } from "./ICartTerms";
import { measureCartTerms } from "./measureCartTerms";
import { placeCart } from "./placeCart";

/**
 * A floor on the axle, a seat box with its cushion over it, and the floor ahead of
 * the seat for the feet.
 */
export function declareCartBench(bench: IBench): ICartBody {
  const { half, front } = bench;
  const radius = scaled(0.5, quantity<Dimension>("wheelDiameter"));
  const width = scaled(2, measureCartTerms(half));
  const inner = scaled(2, measureCartTerms(bench.cushion));
  const end = measureCartTerms(front);
  const board = quantity<Dimension>("floorBoard");
  const behind = quantity<Dimension>("floorBehind");
  const seat = quantity<Dimension>("seatHeight");
  const edge = quantity<Dimension>("seatAhead");
  const depth = quantity<Dimension>("benchDepth");
  const cushion = quantity<Dimension>("cushion");
  const paint = { color: "paint", density: MATERIAL_DENSITIES.pine };
  const cloth = { color: "cloth", density: MATERIAL_DENSITIES.foamRubber };
  // It turns about a line over the seat's rear edge and folds down behind it.
  const cover = declareFoldingHood<Dimension>(
    bench.hood,
    {
      ...placeCart(0, sum(seat, bench.hood?.height ?? 0), difference(edge, depth)),
      facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
    },
    sum(width, quantity<Dimension>("hoodRoom")),
    "metal",
  );
  const { parts, connections } = declareBoxes<Dimension>([
    {
      id: "floor",
      size: [width, board, sum(end, behind)],
      on: placeCart(0, radius, scaled(-1, behind)),
      by: { y: "min", z: "min" },
      ...paint,
    },
    ...(bench.dash
      ? [
          {
            // Standing on the floor's front end, centred on it.
            id: "dash",
            size: [width, quantity<Dimension>("dashHeight"), quantity<Dimension>("dashDepth")],
            on: { part: "floor", align: { y: "max", z: "max" } },
            by: { y: "min" },
            ...paint,
          } satisfies Row,
        ]
      : []),
    {
      // Standing on the floor up to under the cushion.
      id: "seat-box",
      size: [width, difference(difference(seat, cushion), sum(radius, board)), depth],
      on: placeCart(0, sum(radius, board), edge),
      by: { y: "min", z: "max" },
      ...paint,
    },
    {
      id: "cushion",
      size: [inner, cushion, depth],
      on: { part: "seat-box", align: { y: "max" } },
      by: { y: "min" },
      ...cloth,
    },
    ...(bench.back
      ? [
          {
            // Standing behind the cushion.
            id: "backrest",
            size: [width, quantity<Dimension>("backHeight"), quantity<Dimension>("backDepth")],
            on: { part: "cushion", align: { y: "max", z: "min" } },
            by: { y: "min", z: "max" },
            ...cloth,
          } satisfies Row,
        ]
      : []),
  ]);
  return {
    form: {
      parts: [...parts, ...cover.parts],
      fits: [
        {
          parts: [bench.axle, "floor"],
          depth: scaled(0.5, quantity<Dimension>("axleDiameter")),
        },
      ],
      connections: [...connections, ...cover.connections],
      joints: cover.joints,
      couplings: cover.couplings,
      sites: [
        sitting({
          id: "seat",
          at: placeCart(0, seat, edge),
          depth,
          width: inner,
        }),
        {
          id: "footboard",
          at: placeCart(0, sum(radius, board), scaled(0.5, sum(end, edge))),
          width,
          depth: difference(end, edge),
        },
      ],
    },
    floor: "floor",
    half,
    front,
    under: { wheelDiameter: 0.5 },
    bolster: width,
    beside: ["floor", ...(bench.dash ? ["dash"] : [])],
    over: ["floor", ...(bench.dash ? ["dash"] : [])],
    constraints: [
      {
        terms: {
          seatHeight: 1,
          cushion: -1,
          wheelDiameter: -0.5,
          floorBoard: -1,
        },
        minimum: 0,
        reason: "The seat stands over the floor on the axle.",
      },
    ],
  };
}
type Dimension = AutoMovieArchetypeCart.Dimension;

type Row = IAutoMovieModelDeclaration.IBind<IBoxRow, Dimension>;

/** What a bench stands on and what it has beside its seat. */
interface IBench {
  /** The part of the axle under the floor. */
  axle: string;

  /** Half the floor's width. */
  half: ICartTerms;

  /** Half the cushion's width. */
  cushion: ICartTerms;

  /** The floor's front end ahead of the axle. */
  front: ICartTerms;

  /** Whether a board stands across the floor's front end. */
  dash: boolean;

  /** Whether the seat has a back. */
  back: boolean;

  /** A folding hood over the seat; none when absent. */
  hood?: AutoMovieArchetypeCart.IHood;
}
