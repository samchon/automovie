import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { CELLO_BUILD } from "../cello/CELLO_BUILD";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { bowedPieces } from "./bowedPieces";
import { layInstrument } from "./layInstrument";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * A cello standing on its endpin, belly toward `+Z`, the player behind it and the highest string
 * on `+X`, the player's left. The endpin slides up into the body once the thumb screw on the
 * player's right is loose, and stays where it is when the screw is turned back.
 */
export function declareCelloPart(
  params: AutoMovieArchetypeCello.ICelloPartParams,
  reference: typeof AutoMovieArchetypeCello.REFERENCE.cello,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const build: AutoMovieArchetypeCello.IBuild = { ...CELLO_BUILD, ...params.build };
  const { bodyLength, upperBout, bodyDepth, neckLength, neckWidth } = size;
  const { bridgeHeight, stringSpacing, endpinLength: pinLength } = size;
  const share = (value: Measure): Measure => times(value, bodyLength);
  const up = (value: Measure): Measure => plus(pinLength, share(value));
  const spaces = (value: Measure): Measure => times(value, stringSpacing);
  const bowed = bowedPieces({
    lay: layInstrument("upright", [0, pinLength, 0]),
    form: build,
    plate: build.plate,
    // The ribs stand also for the blocks, the linings and the bass bar inside. With this density the
    // reference cello has its reference mass.
    ribKgPerM3: 835,
    soundHole: build.soundHole,
    bridge: build.bridge,
    tailpiece: build.tailpiece,
    high: 1,
    size: {
      outline: build.outline,
      bodyLength,
      lowerBout: size.lowerBout,
      waist: size.waist,
      upperBout,
      depth: bodyDepth,
      stop: size.bodyStop,
      neckLength,
      neckWidth,
      neckDepth: times(build.neck.depth, neckWidth),
      boardThickness: times(build.neck.board, neckWidth),
      boardLength: size.boardLength,
      flare: build.neck.flare,
      bridgeHeight,
      projection: size.projection,
      spacing: stringSpacing,
      nutSpacing: spaces(build.strings.nut),
      string: build.strings.thick,
      pegboxLength: times(build.pegbox, neckLength),
      pegboxLean: build.pegboxLean,
      pegs: build.pegs.along.map((beyond) => times(beyond, neckLength)),
    },
  });
  const { screw } = build.endpin;
  const screwRadius: Measure = spaces(times(0.5, screw.thick));
  const screwEnd: Measure = spaces(less(times(-1, build.endButton[1]), screw.reach));
  const screwAt: Measure = up(times(-0.5, build.endButton[0]));
  const wing: Measure = spaces(times(0.5, screw.wing));
  const knee = (side: 1 | -1): IObjectPart.ISite => ({
    at: [times(times(0.5, side), upperBout), up(less(1, build.outline.upper)), 0],
    turn: BAR_LAYS[side === 1 ? "y+x" : "y-x"].site,
    surface: { type: "rectangle", width: share(build.kneeContact), depth: bodyDepth },
    matter: "wood",
  });
  const saddle = build.bridge[build.bridge.length - 1]!;
  const halfway: Measure = plus(up(1), times(0.5, neckLength));
  return declareObjectPart({
    kg,
    panels: bowed.panels,
    groups: bowed.groups,
    pieces: {
      ...bowed.pieces,
      endpin: rodBetween(spaces(times(0.5, build.endpin.thick)), [0, 0, 0], [0, up(build.endpinTuck), 0], {
        matter: "steel",
        on: "endpinDraw",
      }),
      endButton: rodPiece(spaces(build.endButton[1]), share(build.endButton[0]), {
        matter: "wood",
        kgPerM3: MATERIAL_DENSITIES.ebony,
        bore: spaces(times(times(0.5, build.endButtonBore), build.endpin.thick)),
        at: [0, screwAt, 0],
      }),
      endpinScrew: rodBetween(
        screwRadius,
        [spaces(times(-1, build.endButton[1])), screwAt, 0],
        [screwEnd, screwAt, 0],
        { matter: "steel", on: "endpinScrew" },
      ),
      endpinWing: rodBetween(
        screwRadius,
        [screwEnd, less(screwAt, wing), 0],
        [screwEnd, plus(screwAt, wing), 0],
        { matter: "steel", on: "endpinScrew" },
      ),
    },
    moves: {
      ...bowed.moves,
      endpinDraw: { type: "slide", range: [0, times(build.endpin.draw, pinLength)] },
      endpinScrew: {
        type: "hinge",
        range: [0, screw.turn],
        at: [screwEnd, screwAt, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X_ROLL,
      },
    },
    rig: {
      couplings: [
        {
          type: "latch",
          id: "endpinClamp",
          locked: { of: "endpinDraw" },
          by: { of: "endpinScrew" },
          free: { least: screw.turn, most: screw.turn },
        },
      ],
    },
    sites: {
      ...bowed.sites,
      endpin: {
        at: [0, 0, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "point" },
        matter: "steel",
        on: "endpinDraw",
      },
      leftUpperBout: knee(1),
      rightUpperBout: knee(-1),
      chestContact: {
        at: [0, up(build.chestContact[1]), times(-0.5, bodyDepth)],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: {
          type: "rectangle",
          width: times(build.chestContact[0], upperBout),
          depth: share(build.kneeContact),
        },
        matter: "wood",
      },
      neck: bodyGrip(
        [0, halfway, bowed.neckZ(times(0.5, neckLength))],
        "y-z",
        times(build.neckContact[1], neckLength),
        times(times(0.5, build.neckContact[0]), neckWidth),
        { matter: "wood" },
      ),
      fingerboard: {
        at: [0, halfway, bowed.face(times(0.5, neckLength))],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "rectangle", width: neckWidth, depth: neckLength },
        matter: "wood",
      },
      bridge: {
        at: [0, plus(pinLength, bowed.bridgeY), bowed.bridgeTop],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: {
          type: "rectangle",
          width: spaces(saddle.wide),
          depth: times(saddle.thick, bridgeHeight),
        },
        matter: "wood",
      },
    },
  });
}
