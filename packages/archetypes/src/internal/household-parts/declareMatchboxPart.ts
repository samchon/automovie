import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { SURFACE_ROUGHNESS } from "../authored-measures/SURFACE_ROUGHNESS";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { TABLETOP_SOCIAL_PROPS_COLORS } from "../tabletop-social-props/TABLETOP_SOCIAL_PROPS_COLORS";
import { matchPieces } from "./matchPieces";

type Measure = IObjectPart.Measure;

/** A matchbox along `+Z`: a sleeve open at both ends and a tray of matches that slides in it. */
export function declareMatchboxPart(
  params: AutoMovieArchetypeTabletopSocialProps.IMatchboxPartParams,
  reference: (typeof AutoMovieArchetypeTabletopSocialProps.REFERENCE)["matchbox"],
  stock: typeof AutoMovieArchetypeTabletopSocialProps.HEAD,
): IAutoMoviePartAssembly {
  const { matches: whole, trayTravel, ...weighed } = reference;
  const { size, kg } = ownSizes(weighed, params, [params.matches, params.head]);
  const { width, height, length, wall, play, strikeLength, strikeThickness } = size;
  const colors = { ...TABLETOP_SOCIAL_PROPS_COLORS, ...params.colors };
  const matches: number = params.matches ?? whole;
  const half: Measure = scaled<string>(0.5, width);
  const bore: Measure = difference<string>(half, wall);
  const roof: Measure = difference<string>(height, wall);
  const outer: Measure = difference<string>(bore, play);
  const inner: Measure = difference<string>(outer, wall);
  const top: Measure = difference<string>(roof, play);
  const floor: Measure = scaled<string>(2, wall);
  const deep: Measure = difference<string>(top, wall);
  const between: Measure = difference<string>(length, scaled<string>(2, wall));
  const middle: Measure = scaled<string>(0.5, height);
  const strip: Measure = difference<string>(height, scaled<string>(2, wall));
  const layer: Measure = sum<string>(floor, size.headDiameter);
  const on = "tray";
  const card = {
    matter: "paper",
    color: colors.tray,
    roughness: SURFACE_ROUGHNESS.bareCard,
    on,
  } as const;
  const rectangle = (side: Measure, low: Measure, high: Measure) => [
    { x: scaled<string>(-1, side), y: low },
    { x: side, y: low },
    { x: side, y: high },
    { x: scaled<string>(-1, side), y: high },
  ];
  const end = (side: 1 | -1): IObjectPart.IPiece => ({
    ...boxPiece([scaled<string>(2, outer), deep, wall], {
      ...card,
      at: [
        0,
        sum<string>(wall, scaled<string>(0.5, deep)),
        scaled<string>(0.5 * side, difference<string>(length, wall)),
      ],
    }),
    drawing: JOINERY_DRESSES.board,
  });
  const strike = (side: 1 | -1): IObjectPart.IPiece => ({
    ...boxPiece([strikeThickness, strip, strikeLength], {
      matter: "paper",
      color: colors.strike,
      roughness: SURFACE_ROUGHNESS.strikingSurface,
      at: [
        scaled<string>(side, sum<string>(half, scaled<string>(0.5, strikeThickness))),
        middle,
        0,
      ],
    }),
    drawing: JOINERY_DRESSES.board,
  });
  return declareObjectPart({
    kg,
    pieces: {
      sleeve: {
        matter: "paper",
        color: colors.sleeve,
        roughness: SURFACE_ROUGHNESS.printedCard,
        shape: {
          type: "extrusion",
          outer: rectangle(half, 0, height),
          holes: [rectangle(bore, wall, roof)],
          depth: length,
        },
        volume: product<string>(
          length,
          difference<string>(
            product<string>(width, height),
            product<string>(2, bore, difference<string>(roof, wall)),
          ),
        ),
      },
      trayBody: {
        ...card,
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled<string>(-1, outer), y: wall },
            { x: outer, y: wall },
            { x: outer, y: top },
            { x: inner, y: top },
            { x: inner, y: floor },
            { x: scaled<string>(-1, inner), y: floor },
            { x: scaled<string>(-1, inner), y: top },
            { x: scaled<string>(-1, outer), y: top },
          ],
          depth: between,
        },
        volume: product<string>(
          scaled<string>(2, between),
          wall,
          sum<string>(inner, deep),
        ),
      },
      trayFront: end(1),
      trayBack: end(-1),
      strikeStrip: strike(1),
      strikeStripFar: strike(-1),
      ...Object.fromEntries(
        Array.from({ length: matches }, (_, index) => {
          const { stick, head } = matchPieces(
            size,
            params.head ?? stock,
            params.colors,
            [
              scaled<string>((2 * index + 1) / matches - 1, inner),
              sum<string>(floor, scaled<string>(0.5, size.headDiameter)),
            ],
            on,
          );
          return [[`match${index}`, stick], [`matchHead${index}`, head]] as const;
        }).flat(),
      ),
    },
    moves: {
      tray: {
        type: "slide",
        range: [0, params.trayTravel ?? trayTravel],
        at: [0, floor, 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      },
    },
    sites: {
      sleeve: bodyGrip([0, middle, 0], "z+y", length, half, { matter: "paper" }),
      trayPush: {
        on,
        at: [0, sum<string>(wall, scaled<string>(0.5, deep)), scaled<string>(-0.5, length)],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "rectangle", width: scaled<string>(2, outer), depth: deep },
        matter: "paper",
      },
      trayInside: {
        on,
        at: [0, layer, 0],
        surface: { type: "rectangle", width: scaled<string>(2, inner), depth: between },
        height: difference<string>(top, layer),
      },
      strikeStrip: {
        at: [sum<string>(half, strikeThickness), middle, 0],
        turn: BAR_LAYS["z+x"].site,
        surface: { type: "rectangle", width: strikeLength, depth: strip },
        matter: "paper",
      },
    },
  });
}
