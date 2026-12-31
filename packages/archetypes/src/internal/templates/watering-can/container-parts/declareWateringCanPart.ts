import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWateringCan } from "../../../../templates/props/AutoMovieArchetypeWateringCan";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { turnedWall } from "../detail-forms/turnedWall";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { barHandle } from "../object-parts/barHandle";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { pouredStreams } from "../object-parts/pouredStreams";
import { roundVessel } from "../object-parts/roundVessel";
import { turnedPiece } from "../object-parts/turnedPiece";
import { spanning } from "../part-templates/mechanism/spanning";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { WATERING_CAN_BUILD } from "../watering-can/WATERING_CAN_BUILD";
import { WATERING_CAN_REFERENCE } from "../watering-can/WATERING_CAN_REFERENCE";
import { roseGrid } from "../watering-can/roseGrid";

type Measure = IObjectPart.Measure;

/** The fewest rows of holes that let water out of the rose. */
const ROWS: number = 1;

/** A round can with a covered top, a rising spout that ends in a rose, and two handles. */
export function declareWateringCanPart(
  params: AutoMovieArchetypeWateringCan.IPartParams = {},
): IAutoMoviePartAssembly {
  const matter: IObjectPart.Matter = params.matter ?? "plastic";
  const { size, kg } = ownSizes(WATERING_CAN_REFERENCE, params, [params.matter, params.build]);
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

  const facing: IObjectPart.IPlaced["facing"] = {
    out: [0, size.spoutRise, size.spoutReach],
    along: [1, 0, 0],
  };
  const mouth: IObjectPart.Point = [
    0,
    sum<string>(size.spoutRootHeight, size.spoutRise),
    sum<string>(radius, size.spoutReach),
  ];
  const root: Measure = scaled<string>(0.5, size.spoutRootDiameter);
  const tip: Measure = scaled<string>(0.5, size.spoutTipDiameter);
  const rose: Measure = scaled<string>(0.5, size.roseDiameter);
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
  const { rows: stated, reach, hole, face } = { ...WATERING_CAN_BUILD, ...params.build };
  const count = { name: "rows", value: stated, least: ROWS, reason: "Water leaves by the holes." };
  const plateRadius = difference<string>(rose, wall);
  const share = roseGrid(stated, reach);
  const x = scaled<string>(share("{row}"), plateRadius);
  const z = scaled<string>(share("{column}"), plateRadius);
  const plate = scaled<string>(face, wall);
  const half = scaled<string>(0.5, plate);
  const opening = scaled<string>(hole, plateRadius);
  const water = params.stream && pouredStreams(params.stream, {
    "stream{column.flat}": {
      at: mouth,
      // The mouth lies one rose length behind each outlet in its own frame.
      mount: [
        scaled<string>(-1, x),
        scaled<string>(-1, size.roseLength),
        scaled<string>(-1, z),
      ],
      facing,
    },
  }, scaled<never>(stated, stated));
  return declareObjectPart({
    kg,
    groups: [{
      index: "row",
      count,
      ...(water && { atFirst: { rig: { channels: water.channels } } }),
      each: {
        groups: [{
          index: "column",
          count,
          each: {
            childHoles: {
              roseFace: [[{
                center: { x, y: scaled<string>(-1, z) },
                radii: { x: opening, y: opening },
                from: 0, to: 360, segments: 6,
              }]],
            },
            ...(water && { pieces: water.pieces, outputs: water.outputs }),
          },
        }],
      },
    }],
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
          spout: {
            matter,
            shape: {
              ...spanning([0, size.spoutRootHeight, radius], mouth),
              wall: {
                from: { outer: root, inner: difference<string>(root, wall) },
                to: { outer: tip, inner: difference<string>(tip, wall) },
                overlap: { normal: { x: 0, y: 0, z: 1 }, depth: wall },
              },
            },
          },
          rose: turnedPiece(
            [
              { y: 0, radius: tip, bore: difference<string>(tip, wall) },
              { y: difference<string>(size.roseLength, plate), radius: rose, bore: plateRadius },
              {
                y: size.roseLength,
                radius: rose,
                bore: plateRadius,
              },
            ],
            {
              matter, facing, at: mouth,
              sites: {
                mouth: { surface: { type: "round", radius: difference<string>(tip, wall) } },
              },
            },
          ),
          roseFace: {
            matter,
            at: mouth,
            // The extrusion's +Z follows the spout. Its +Y faces opposite the rose's +Z.
            facing: { out: [0, size.spoutReach, scaled<string>(-1, size.spoutRise)], along: [1, 0, 0] },
            mount: [0, 0, difference<string>(half, size.roseLength)],
            shape: {
              type: "extrusion",
              outer: [{
                center: { x: 0, y: 0 },
                radii: { x: plateRadius, y: plateRadius },
                from: 0, to: 360, segments: 24,
              }],
              depth: plate,
            },
            sites: {
              roseHead: {
                at: [0, 0, half],
                turn: OBJECT_TURNS.Y_TO_POS_Z,
                surface: { type: "round", radius: rose },
                matter,
              },
            },
          },
          ...rear.pieces,
          ...top.pieces,
        },
        [
          [/^cover$/, ROUND_DRESSES.annularPlate],
          [/^(?:spout|rose)$/, ROUND_DRESSES.easedRing],
          [/Bar$/, ROUND_DRESSES.contouredGrip],
          [/Post[AB]$/, ROUND_DRESSES.bar],
        ],
      ),
    },
    sites: {
      rest: sites.rest,
      inside: sites.inside,
      rearGrip: rear.site,
      topGrip: top.site,
      fillMouth: {
        at: [0, size.bodyHeight, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: fill },
      },
    },
  });
}
