import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { cutCorners } from "../object-parts/cutCorners";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { rodPiece } from "../object-parts/rodPiece";
import { TABLETOP_SOCIAL_PROPS_COLORS } from "../tabletop-social-props/TABLETOP_SOCIAL_PROPS_COLORS";
import { layClockReading } from "../tabletop-social-props/layClockReading";

type Measure = IObjectPart.Measure;

/** Density of the hollow case with its works and batteries, kilograms per cubic metre. An estimate. */
const CASE: number = 268;

/** How far the bars of a reading stand out of the display, of the display's own rise. */
const PRINT: number = 0.1;

/** A chess clock facing `+Z`: a display for each player and a sprung button above it. */
export function declareChessClockPart(
  params: AutoMovieArchetypeTabletopSocialProps.IChessClockPartParams,
  reference: (typeof AutoMovieArchetypeTabletopSocialProps.REFERENCE)["chessClock"],
  stock: typeof AutoMovieArchetypeTabletopSocialProps.SIGN,
): IAutoMoviePartAssembly {
  const { buttonTravel, ...weighed } = reference;
  const { size, kg } = ownSizes(weighed, params);
  const { width, height, depth, caseCorner: corner, displayRise, displayWidth, displayHeight } = size;
  const colors = { ...TABLETOP_SOCIAL_PROPS_COLORS, ...params.colors };
  const sign = { ...stock, ...params.sign };
  const button: Measure = scaled<string>(0.5, size.buttonDiameter);
  const rise: Measure = size.buttonRise;
  const top: Measure = sum<string>(height, rise);
  const middle: Measure = scaled<string>(0.5, height);
  const front: Measure = scaled<string>(0.5, depth);
  const glass: Measure = sum<string>(front, displayRise);
  const print: Measure = scaled<string>(PRINT, displayRise);
  const plastic = { matter: "plastic" } as const;
  const pieces: Record<string, IObjectPart.IPiece> = {
    body: {
      ...plastic,
      kgPerM3: CASE,
      color: colors.case,
      at: [0, middle, 0],
      shape: {
        type: "extrusion",
        outer: cutCorners(scaled<string>(0.5, width), middle, corner),
        depth,
      },
      volume: product<string>(
        depth,
        difference<string>(
          product<string>(width, height),
          product<string>(2, corner, corner),
        ),
      ),
      drawing: Sketch.padded<string>({
        width,
        height,
        depth,
        along: "z",
        round: scaled<string>(0.5, corner),
        corner,
      }),
    },
  };
  const moves: Record<string, IObjectPart.IMove> = {};
  const sites: Record<string, IObjectPart.ISite> = {};
  // Each player has the middle of one half of the clock.
  for (const [side, quarter] of [["left", 0.25], ["right", -0.25]] as const) {
    const x: Measure = scaled<string>(quarter, width);
    const move = `${side}Button`;
    pieces[`${side}Display`] = boxPiece([displayWidth, displayHeight, displayRise], {
      ...plastic,
      color: colors.display,
      at: [x, middle, sum<string>(front, scaled<string>(0.5, displayRise))],
    });
    for (const [index, stroke] of layClockReading(
      params.reading?.[side] ?? "5:00",
      sign,
    ).strokes.entries())
      pieces[`${side}Stroke${index}`] = boxPiece(
        [
          scaled<string>(stroke.width, displayHeight),
          scaled<string>(stroke.height, displayHeight),
          print,
        ],
        {
          ...plastic,
          color: colors.digits,
          drawn: true,
          at: [
            sum<string>(x, scaled<string>(stroke.x, displayHeight)),
            sum<string>(middle, scaled<string>(stroke.y, displayHeight)),
            sum<string>(glass, scaled<string>(0.5, print)),
          ],
        },
      );
    pieces[`${side}Key`] = rodPiece(button, rise, {
      ...plastic,
      color: colors.button,
      on: move,
      at: [x, sum<string>(height, scaled<string>(0.5, rise)), 0],
      drawing: Sketch.revolve<string>(
        ([[0, -0.5], [1, -0.5], [1, 0.36], [0.97, 0.46], [0.9, 0.5], [0, 0.5]] as const).map(
          ([out, up]) => ({ x: scaled<string>(out, button), y: scaled<string>(up, rise) }),
        ),
      ),
    });
    moves[move] = {
      type: "slide",
      range: [0, params.buttonTravel ?? buttonTravel],
      at: [x, top, 0],
      turn: OBJECT_TURNS.Y_TO_NEG_Y,
    };
    sites[move] = {
      ...plastic,
      on: move,
      at: [x, top, 0],
      surface: { type: "round", radius: button },
    };
  }
  return declareObjectPart({ kg, pieces, moves, sites });
}
