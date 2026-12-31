import type { AutoMovieArchetypeCart } from "../../../models/vehicles/land/AutoMovieArchetypeCart";
import type { ICartTerms } from "../../wheeled-carriages/ICartTerms";
import { measureCartTerms } from "../../wheeled-carriages/measureCartTerms";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { facing } from "../mechanism/facing";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { seatContact } from "../mechanism/seatContact";
import { times } from "../mechanism/times";
import { CART_SIZE } from "./CART_SIZE";
import type { CartPaint } from "./CartPaint";
import type { ICartStand } from "./ICartStand";
import { foldingHood } from "./foldingHood";

/** Estimated weight of each gore of a hood against all that is of wood and cloth. */
const GORE = 0.03;

/**
 * A floor on the axle, a seat box with its cushion over it, and the floor ahead of the seat for the
 * feet.
 *
 * @param bench Half the width of the floor and of the cushion, the front end of the floor ahead of
 *   the axle, whether a dash stands on that end and a back behind the seat, and its hood.
 */
export function cartBench(
  bench: Readonly<{
    half: ICartTerms;
    cushion: ICartTerms;
    front: ICartTerms;
    dash: boolean;
    back: boolean;
    hood?: AutoMovieArchetypeCart.IHood;
  }>,
  paint: CartPaint,
): ICartStand {
  const { dashHeight, dashDepth, seatHeight, seatAhead, benchDepth, floorBoard } = CART_SIZE;
  const half: PartMeasure = measureCartTerms(bench.half);
  const inner: PartMeasure = measureCartTerms(bench.cushion);
  const end: PartMeasure = measureCartTerms(bench.front);
  const width: PartMeasure = times(2, half);
  const under: PartMeasure = times(0.5, CART_SIZE.wheelDiameter);
  const top: PartMeasure = plus(under, floorBoard);
  const pad: PartMeasure = minus(seatHeight, CART_SIZE.cushion);
  const rear: PartMeasure = minus(seatAhead, benchDepth);
  const wood = { ...BY_VOLUME, color: paint.paint };
  const cloth = { ...BY_VOLUME, color: paint.cloth };
  const { hood } = bench;
  const cover =
    hood === undefined
      ? undefined
      : foldingHood(
          hood,
          [0, plus(seatHeight, hood.height), rear],
          plus(width, CART_SIZE.hoodRoom),
          "-z",
          GORE,
          paint.cloth,
        );
  return {
    solids: {
      floor: blockSolid(
        "pine",
        [times(-1, half), under, times(-1, CART_SIZE.floorBehind)],
        [half, top, end],
        wood,
      ),
      ...(bench.dash
        ? {
            // It stands on the floor's front end, centred on it.
            dash: boxSolid(
              "pine",
              [width, dashHeight, dashDepth],
              [0, plus(top, times(0.5, dashHeight)), end],
              wood,
            ),
          }
        : {}),
      seatBox: blockSolid("pine", [times(-1, half), top, rear], [half, pad, seatAhead], wood),
      cushion: blockSolid(
        "foamRubber",
        [times(-1, inner), pad, rear],
        [inner, seatHeight, seatAhead],
        cloth,
      ),
      ...(bench.back
        ? {
            backrest: blockSolid(
              "foamRubber",
              [times(-1, half), seatHeight, minus(rear, CART_SIZE.backDepth)],
              [half, plus(seatHeight, CART_SIZE.backHeight), rear],
              cloth,
            ),
          }
        : {}),
      ...(cover === undefined ? {} : { hoodFoot: cover.foot }),
    },
    sites: {
      seat: seatContact([times(2, inner), benchDepth], [0, seatHeight, seatAhead]),
      footboard: padContact(
        [width, minus(end, seatAhead)],
        [0, top, times(0.5, plus(end, seatAhead))],
        facing("+y"),
      ),
    },
    ...(cover === undefined ? {} : { members: cover.members, couplings: cover.couplings }),
    half: bench.half,
    front: bench.front,
    under: { wheelDiameter: 0.5 },
    bolster: width,
    corner: [half, top, end],
    constraints: [
      {
        terms: { seatHeight: 1, cushion: -1, wheelDiameter: -0.5, floorBoard: -1 },
        minimum: 0,
        reason: "The seat stands over the floor on the axle.",
      },
    ],
  };
}
