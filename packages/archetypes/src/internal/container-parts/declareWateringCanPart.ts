import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWateringCan } from "../../models/props/container/AutoMovieArchetypeWateringCan";
import { builtCount } from "../authored-measures/builtCount";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { turnedWall } from "../detail-forms/turnedWall";
import { FIXTURE_DRESSES } from "../fixture-detail/FIXTURE_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { barHandle } from "../object-parts/barHandle";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { pouredStreams } from "../object-parts/pouredStreams";
import { product } from "../object-parts/product";
import { roundVessel } from "../object-parts/roundVessel";
import { tilted } from "../object-parts/tilted";
import { turnedPiece } from "../object-parts/turnedPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { WATERING_CAN_BUILD } from "../watering-can/WATERING_CAN_BUILD";
import { WATERING_CAN_REFERENCE } from "../watering-can/WATERING_CAN_REFERENCE";

type Measure = IObjectPart.Measure;

/** The fewest rows of holes that let water out of the rose. */
const ROWS: number = 1;

/** A round can with a covered top, a rising spout that ends in a rose, and two handles. */
export function declareWateringCanPart(
  params: AutoMovieArchetypeWateringCan.IPartParams,
): IAutoMoviePartAssembly {
  const matter: IObjectPart.Matter = params.matter ?? "plastic";
  const { size, kg } = ownSizes(WATERING_CAN_REFERENCE, params, [params.matter]);
  const radius: Measure = scaled<string>(0.5, size.bodyDiameter);
  const wall: Measure = size.wallThickness;
  const hollow: Measure = difference<string>(radius, wall);
  const fill: Measure = scaled<string>(0.5, size.fillDiameter);
  const bar: Measure = scaled<string>(0.5, size.handleDiameter);
  const { pieces, sites } = roundVessel({
    outline: [
      { y: 0, radius },
      { y: size.bodyHeight, radius },
    ],
    wall,
    floor: wall,
    matter,
  });

  // The spout leans forward from upright by the angle between its rise and its reach.
  const turn: IObjectPart.Turn = tilted("x", {
    function: "atan",
    of: quotient<string>(size.spoutReach, size.spoutRise),
  });
  const length: Measure = {
    function: "sqrt",
    of: sum<string>(
      product<string>(size.spoutRise, size.spoutRise),
      product<string>(size.spoutReach, size.spoutReach),
    ),
  };
  const along = (distance: Measure): IObjectPart.Point => [
    0,
    sum<string>(
      size.spoutRootHeight,
      product<string>(distance, quotient<string>(size.spoutRise, length)),
    ),
    sum<string>(
      radius,
      product<string>(distance, quotient<string>(size.spoutReach, length)),
    ),
  ];
  const root: Measure = scaled<string>(0.5, size.spoutRootDiameter);
  const tip: Measure = scaled<string>(0.5, size.spoutTipDiameter);
  const rose: Measure = scaled<string>(0.5, size.roseDiameter);
  // Its slanted end goes this far into the can, so that it meets the wall all round.
  const sunk: Measure = sum<string>(
    wall,
    product<string>(root, quotient<string>(size.spoutRise, size.spoutReach)),
  );

  const rear = barHandle("rear", {
    lay: "y-z",
    at: [
      0,
      scaled<string>(0.5, sum<string>(size.rearHandleTop, size.rearHandleBottom)),
      scaled<string>(-1, hollow),
    ],
    length: difference<string>(size.rearHandleTop, size.rearHandleBottom),
    radius: bar,
    stand: sum<string>(size.rearHandleReach, wall),
    matter,
  });
  const top = barHandle("top", {
    lay: "z+y",
    at: [0, difference<string>(size.bodyHeight, wall), 0],
    length: sum<string>(size.topHandleSpan, size.handleDiameter),
    radius: bar,
    stand: sum<string>(size.topHandleRise, wall),
    matter,
  });
  const roseCenter: IObjectPart.Point = along(sum<string>(length, size.roseLength));
  const { rows: stated, reach } = { ...WATERING_CAN_BUILD, ...params.build };
  const rows: number = builtCount(stated, ROWS);
  const water = (() => {
    if (params.stream === undefined || rows === 0) return undefined;
    const plateRadius: Measure = difference<string>(rose, wall);
    const holes: readonly number[] = Array.from({ length: rows }, (_, row) =>
      rows === 1 ? 0 : reach * ((2 * row) / (rows - 1) - 1),
    );
    const cosTilt: Measure = quotient<string>(size.spoutRise, length);
    const sinTilt: Measure = quotient<string>(size.spoutReach, length);
    const places: Record<string, IObjectPart.IPlaced> = {};
    let index: number = 0;
    for (const xShare of holes) {
      for (const yShare of holes) {
        const offsetY: Measure = scaled<string>(yShare, plateRadius);
        places[`stream${index++}`] = {
          at: [
            scaled<string>(xShare, plateRadius),
            difference<string>(roseCenter[1], product<string>(offsetY, sinTilt)),
            sum<string>(roseCenter[2], product<string>(offsetY, cosTilt)),
          ],
          turn,
        };
      }
    }
    return pouredStreams(params.stream, places);
  })();

  return declareObjectPart({
    kg,
    ...(params.stream === undefined
      ? {}
      : { counts: { rows: { count: stated, least: ROWS, reason: "Water leaves by the holes." } } }),
    pieces: {
      ...dressPieces(
        {
          body: {
            ...pieces.body,
            drawing: turnedWall<string>({
              foot: radius,
              rim: radius,
              wall,
              height: size.bodyHeight,
            }),
          },
          cover: turnedPiece(
            [
              { y: 0, radius: hollow, bore: fill },
              { y: wall, radius: hollow, bore: fill },
            ],
            { matter, at: [0, difference<string>(size.bodyHeight, wall), 0] },
          ),
          spout: turnedPiece(
            [
              {
                y: scaled<string>(-1, sunk),
                radius: root,
                bore: difference<string>(root, wall),
              },
              { y: length, radius: tip, bore: difference<string>(tip, wall) },
            ],
            { matter, turn, at: along(0) },
          ),
          rose: turnedPiece(
            [
              { y: 0, radius: tip, bore: difference<string>(tip, wall) },
              {
                y: difference<string>(size.roseLength, wall),
                radius: rose,
                bore: difference<string>(rose, wall),
              },
            ],
            { matter, turn, at: along(length) },
          ),
          roseFace: turnedPiece(
            [
              { y: difference<string>(size.roseLength, wall), radius: rose },
              { y: size.roseLength, radius: rose },
            ],
            { matter, turn, at: along(length) },
          ),
          ...rear.pieces,
          ...top.pieces,
        },
        [
          [/^cover$/, ROUND_DRESSES.annularPlate],
          [/^(?:spout|rose)$/, ROUND_DRESSES.easedRing],
          [/^roseFace$/, FIXTURE_DRESSES.disc],
          [/Bar$/, ROUND_DRESSES.contouredGrip],
          [/Post[AB]$/, ROUND_DRESSES.bar],
        ],
      ),
      ...water?.pieces,
    },
    ...(water !== undefined ? { rig: { channels: water.channels }, outputs: water.outputs } : {}),
    sites: {
      rest: sites.rest,
      inside: sites.inside,
      rearGrip: rear.site,
      topGrip: top.site,
      mouth: {
        at: along(length),
        turn,
        surface: { type: "round", radius: difference<string>(tip, wall) },
      },
      roseHead: {
        at: roseCenter,
        turn,
        surface: { type: "round", radius: rose },
        matter,
      },
      fillMouth: {
        at: [0, size.bodyHeight, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: fill },
      },
    },
  });
}
