import { LAPTOP_MODELS } from "../handheld-electronics/LAPTOP_MODELS";
import { LAPTOP_REFERENCE } from "./LAPTOP_REFERENCE";
import { LAPTOP_BUILD } from "../handheld-electronics/LAPTOP_BUILD";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeLaptop } from "../../../../templates/props/AutoMovieArchetypeLaptop";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { KEYBOARD_BLOCKS } from "../handheld-electronics/KEYBOARD_BLOCKS";
import { layKeys } from "../handheld-electronics/layKeys";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { keyboardDeck } from "./keyboardDeck";

type Measure = IObjectPart.Measure;

/** How far a drawn mark stands off its surface, so that it shows, metres. */
const RELIEF: number = 0.00005;

/**
 * A shut laptop with its typing edge toward `+Z`. The lid lies on the deck and turns up about
 * the rear top edge, and the display and its grips go with it.
 */
export function declareLaptopPart(
  params: AutoMovieArchetypeLaptop.IPartParams = {},
): IAutoMoviePartAssembly {
  const models: typeof AutoMovieArchetypeLaptop.MODELS = LAPTOP_MODELS;
  const reference: typeof AutoMovieArchetypeLaptop.REFERENCE = LAPTOP_REFERENCE;
  const build: AutoMovieArchetypeLaptop.IBuild = { ...LAPTOP_BUILD, ...params.build };
  const { size, kg } = ownSizes(
    models[params.model ?? "air13"] as Readonly<
      Record<"width" | "depth" | "closedHeight" | "mass", number>
    >,
    params,
    [params.lidThickness],
  );
  const { width, depth } = size;
  const { display, power } = build;
  const { palmRest } = params;
  const margin: Measure = params.margin ?? reference.margin;
  const thickness: Measure = params.lidThickness ?? reference.lidThickness;

  const minus = (left: Measure, right: Measure): Measure => difference<string>(left, right);
  const plus = (left: Measure, right: Measure): Measure => sum<string>(left, right);
  const half = (value: Measure): Measure => scaled<string>(0.5, value);
  const height: Measure = minus(size.closedHeight, thickness);
  const front: Measure = half(depth);
  const lidMiddle: Measure = plus(height, half(thickness));
  const screen: Measure[] = [
    scaled<string>(display.width, width),
    scaled<string>(display.height, depth),
  ];
  const side: Measure = scaled<string>(power.side, margin);
  const keyAt: IObjectPart.Point = [half(minus(width, margin)), height, minus(margin, front)];
  const deck = keyboardDeck(
    { width, depth, height, margin },
    { ...build, proud: 0 },
    layKeys(KEYBOARD_BLOCKS.main),
    palmRest?.depth,
    { x: keyAt[0], z: keyAt[2], side: scaled<string>(power.opening, side) },
  );
  return declareObjectPart({
    kg,
    components: deck.components,
    pieces: {
      ...deck.pieces,
      lid: boxPiece([width, thickness, depth], {
        matter: "aluminium",
        on: "hinge",
        at: [0, lidMiddle, 0],
        // Without a mass of its own it weighs with the deck, by its matter.
        kg: params.lidMass ?? (kg === undefined ? undefined : reference.lidMass),
        bevel: scaled<string>(0.1, thickness),
      }),
      display: boxPiece([screen[0]!, RELIEF, screen[1]!], {
        matter: "glass",
        drawn: true,
        on: "hinge",
        at: [0, minus(height, half(RELIEF)), 0],
      }),
      powerKey: boxPiece([side, scaled<string>(power.depth, height), side], {
        matter: "plastic",
        on: "powerButton",
        at: [keyAt[0], minus(height, scaled<string>(scaled<never>(0.5, power.depth), height)), keyAt[2]],
      }),
      ...(palmRest === undefined
        ? {}
        : {
            trackpad: boxPiece([palmRest.trackpadWidth, RELIEF, palmRest.trackpadDepth], {
              matter: "glass",
              drawn: true,
              at: [0, plus(height, half(RELIEF)), stripMiddle(palmRest.depth)],
            }),
          }),
    },
    moves: {
      hinge: {
        type: "hinge",
        range: [0, params.opening ?? reference.opening],
        at: [0, height, scaled<string>(-1, front)],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
      },
      powerButton: {
        type: "slide",
        range: [0, scaled<string>(power.travel, height)],
        at: keyAt,
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
      },
    },
    sites: {
      ...deck.sites,
      face: {
        at: [0, height, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "rectangle", width: screen[0]!, depth: screen[1]! },
        matter: "glass",
        on: "hinge",
      },
      lid: bodyGrip([0, lidMiddle, front], "x-y", width, half(thickness), {
        matter: "aluminium",
        on: "hinge",
      }),
      lidGrip: bodyGrip([0, lidMiddle, front], "x+z", width, half(thickness), {
        matter: "aluminium",
        on: "hinge",
      }),
      powerButtonPush: {
        at: keyAt,
        surface: { type: "rectangle", width: side, depth: side },
        matter: "plastic",
        on: "powerButton",
      },
      ...(palmRest === undefined ? {} : palmSites(palmRest)),
    },
  });

  /** The middle of the strip before the keys. */
  function stripMiddle(strip: Measure): Measure {
    return minus(front, plus(margin, half(strip)));
  }

  /** The left palm rest and the trackpad in the middle of the strip. */
  function palmSites(
    rest: NonNullable<AutoMovieArchetypeLaptop.IPartParams["palmRest"]>,
  ): Record<string, IObjectPart.ISite> {
    const z: Measure = stripMiddle(rest.depth);
    // Each palm has what the side margin and the trackpad leave of a half.
    const palm: Measure = minus(half(minus(width, rest.trackpadWidth)), margin);
    return {
      palmRestSteady: {
        at: [scaled<string>(-0.5, plus(palm, rest.trackpadWidth)), height, z],
        surface: { type: "rectangle", width: palm, depth: rest.depth },
        matter: "aluminium",
      },
      trackpad: {
        at: [0, height, z],
        surface: { type: "rectangle", width: rest.trackpadWidth, depth: rest.trackpadDepth },
        matter: "glass",
      },
    };
  }
}
