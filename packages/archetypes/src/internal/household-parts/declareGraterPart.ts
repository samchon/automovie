import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { KITCHEN_UTENSIL_COLORS } from "../kitchen-utensil/KITCHEN_UTENSIL_COLORS";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

/** Columns of openings across the face and rows up it where the author counts none. */
const OPENINGS = { columns: 3, rows: 5 } as const;

/** A box grater on its open base, its openings with a raised tooth each toward `+Z`. */
export function declareGraterPart(
  params: AutoMovieArchetypeKitchenUtensil.IGraterPartParams,
  reference: (typeof AutoMovieArchetypeKitchenUtensil.REFERENCE)["grater"],
): IAutoMoviePartAssembly {
  const colors = { ...KITCHEN_UTENSIL_COLORS, ...params.colors };
  const { size, kg } = ownSizes(reference, params, [
    params.columns,
    params.rows,
    params.toothRise,
    params.toothWidth,
  ]);
  const { width, depth, height, wallThickness: wall, holeWidth, holeHeight, handleRise } = size;
  const columns: number = params.columns ?? OPENINGS.columns;
  const rows: number = params.rows ?? OPENINGS.rows;
  const toothRise: Measure = params.toothRise ?? scaled<string>(0.2, holeHeight);
  const toothWidth: Measure = params.toothWidth ?? scaled<string>(0.8, holeWidth);
  const steel = { matter: "steel", color: colors.steel } as const;
  const radius: Measure = scaled<string>(0.5, size.handleDiameter);
  const halfWidth: Measure = scaled<string>(0.5, width);
  const middle: Measure = scaled<string>(0.5, height);
  const face: Measure = scaled<string>(0.5, difference<string>(depth, wall));
  const side: Measure = scaled<string>(0.5, difference<string>(width, wall));
  const within = (whole: Measure): Measure => difference<string>(whole, scaled<string>(2, wall));
  const arch: Measure = sum<string>(height, handleRise);
  const post: Measure = difference<string>(halfWidth, size.handleDiameter);
  const straight: Measure = difference<string>(post, size.handleDiameter);
  const [reachX, reachY]: readonly [Measure, Measure] = [
    scaled<string>(0.5, holeWidth),
    scaled<string>(0.5, holeHeight),
  ];
  const openings = Array.from({ length: columns * rows }, (_, index) => ({
    name: `tooth${index % columns}Row${Math.floor(index / columns)}`,
    x: scaled<string>(((index % columns) + 1) / (columns + 1) - 0.5, width),
    y: scaled<string>((Math.floor(index / columns) + 1) / (rows + 1), height),
  }));
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        grateFace: {
          ...steel,
          at: [0, 0, face],
          shape: {
            type: "extrusion",
            outer: [
              { x: scaled<string>(-1, halfWidth), y: 0 },
              { x: halfWidth, y: 0 },
              { x: halfWidth, y: height },
              { x: scaled<string>(-1, halfWidth), y: height },
            ],
            holes: openings.map(({ x, y }) => [
              { x: difference<string>(x, reachX), y: difference<string>(y, reachY) },
              { x: sum<string>(x, reachX), y: difference<string>(y, reachY) },
              { x: sum<string>(x, reachX), y: sum<string>(y, reachY) },
              { x: difference<string>(x, reachX), y: sum<string>(y, reachY) },
            ]),
            depth: wall,
          },
          volume: product<string>(
            wall,
            difference<string>(
              product<string>(width, height),
              product<string>(openings.length, holeWidth, holeHeight),
            ),
          ),
        },
        // Each tooth leans out from the lower edge of its opening.
        ...Object.fromEntries(
          openings.map(({ name, x, y }): readonly [string, IObjectPart.IPiece] => [
            name,
            {
              ...steel,
              at: [x, difference<string>(y, reachY), face],
              shape: {
                type: "plate",
                width: toothWidth,
                thickness: wall,
                from: { part: null },
                to: { part: null, offset: { y: reachY, z: toothRise } },
                lies: "above",
              },
              volume: product<string>(toothWidth, wall, sum<string>(reachY, scaled<string>(0.5, toothRise))),
            },
          ]),
        ),
        back: boxPiece([width, height, wall], {
          ...steel,
          at: [0, middle, scaled<string>(-1, face)],
        }),
        sideLeft: boxPiece([wall, height, within(depth)], { ...steel, at: [side, middle, 0] }),
        sideRight: boxPiece([wall, height, within(depth)], {
          ...steel,
          at: [scaled<string>(-1, side), middle, 0],
        }),
        top: boxPiece([within(width), wall, within(depth)], {
          ...steel,
          at: [0, difference<string>(height, scaled<string>(0.5, wall)), 0],
        }),
        topGrip: {
          matter: "plastic",
          color: colors.handle,
          shape: {
            type: "path",
            radius,
            round: true,
            points: [
              { x: post, y: height, z: 0 },
              { x: post, y: difference<string>(arch, radius), z: 0 },
              { x: straight, y: arch, z: 0 },
              { x: scaled<string>(-1, straight), y: arch, z: 0 },
              { x: scaled<string>(-1, post), y: difference<string>(arch, radius), z: 0 },
              { x: scaled<string>(-1, post), y: height, z: 0 },
            ],
          },
          volume: product<string>(
            2 * Math.PI,
            radius,
            radius,
            sum<string>(handleRise, sum<string>(straight, radius)),
          ),
        },
      },
      [[/^(?:back|sideLeft|sideRight|top)$/, JOINERY_DRESSES.board]],
    ),
    sites: {
      grip: bodyGrip([0, arch, 0], "x+y", scaled<string>(2, straight), radius, {
        matter: "plastic",
      }),
      grateFace: {
        at: [0, middle, scaled<string>(0.5, depth)],
        turn: BAR_LAYS["x+z"].site,
        surface: { type: "rectangle", width, depth: height },
        matter: "steel",
      },
      rest: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "rectangle", width, depth },
        matter: "steel",
      },
    },
  });
}
