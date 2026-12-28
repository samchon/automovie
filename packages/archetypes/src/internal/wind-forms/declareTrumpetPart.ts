import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWindInstrument } from "../../models/music/AutoMovieArchetypeWindInstrument";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { WIND_BUILD } from "../wind-instrument/WIND_BUILD";
import { WIND_DRESS } from "../wind-instrument/WIND_DRESS";
import { axisTurn } from "./axisTurn";
import { bellPiece } from "./bellPiece";
import { bowPiece } from "./bowPiece";
import { cupPiece } from "./cupPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * Brass, whose tubes and casings are declared thicker than they are, kg/m³. With this density the
 * reference trumpet has its reference mass.
 */
const BRASS = { matter: "steel", kgPerM3: 7173} as const;

const VALVES = [
  { id: "valve1", place: -1 },
  { id: "valve2", place: 0 },
  { id: "valve3", place: 1 },
] as const;

/**
 * A trumpet along `+Z` standing on its valve caps, its bell at that end, three piston valves that
 * press down and the mouthpiece at `-Z`.
 *
 * The lead pipe runs on the player's right (`-X`) of the valves, forward and back into the third;
 * the first leads back round into the bell on the left. The bend at the front of the lead pipe
 * draws out on its two legs, which tunes the trumpet.
 */
export function declareTrumpetPart(
  params: AutoMovieArchetypeWindInstrument.IPartParams<"trumpet">,
  reference: (typeof AutoMovieArchetypeWindInstrument.REFERENCE)["trumpet"],
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const { length, tubeDiameter, bellDiameter, bellLength } = size;
  const { valveDiameter, valveHeight, valveSpacing, valveTravel } = size;
  const build: AutoMovieArchetypeWindInstrument.IBuild["trumpet"] = {
    ...WIND_BUILD.trumpet,
    ...params.build,
  };
  const { bore, hook, mouthpiece, valve } = build;
  const tubes = (share: number): Measure => times(share, tubeDiameter);
  const valves = (share: number): Measure => times(share, valveDiameter);

  const cap: Measure = valves(valve.cap.length);
  const casingTop: Measure = plus(cap, valveHeight);
  const middle: Measure = plus(cap, times(0.5, valveHeight));
  const bend: Measure = tubes(build.bend);
  const upper: Measure = plus(middle, bend);
  const lower: Measure = less(middle, bend);
  const left: Measure = times(0.5, plus(valveDiameter, tubeDiameter));
  const right: Measure = times(-1, left);

  const front: Measure = times(0.5, length);
  const pipeStart: Measure = plus(times(-0.5, length), tubes(mouthpiece.length));
  const tuningZ: Measure = less(front, times(build.slide, bellLength));
  const draught: Measure = tubes(build.draw);
  const rearZ: Measure = times(-build.rear, length);
  const bellZ: Measure = less(front, bellLength);

  /** A straight pipe, or a rod without a bore, along `Z`. */
  const run = (
    [x, y]: readonly [Measure, Measure],
    from: Measure,
    to: Measure,
    more: { readonly radius?: Measure; readonly bore?: Measure; readonly on?: string } = {},
  ): IObjectPart.IPiece => {
    const { radius = tubes(0.5), ...rest } = more;
    return rodPiece(radius, less(to, from), {
      ...BRASS,
      ...rest,
      at: [x, y, times(0.5, plus(from, to))],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    });
  };
  const inside: Measure = tubes(0.5 * bore);
  const bow = { radius: bend, tube: tubes(0.5), bore, half: true } as const;
  const leg = (y: Measure): IObjectPart.IPiece =>
    run([right, y], less(tuningZ, draught), tuningZ, { radius: inside, on: "tuningSlide" });

  const pieces: Record<string, IObjectPart.IPiece> = {
    leadPipe: run([right, upper], pipeStart, tuningZ, { bore: inside }),
    tuningSlide: bowPiece(bow, {
      ...BRASS,
      at: [right, upper, tuningZ],
      turn: axisTurn([0, -1, 0], [1, 0, 0]),
      on: "tuningSlide",
      ferrules: true,
      drain: true,
    }),
    // The legs of the slide lie in both runs until it is drawn.
    tuningLegUpper: leg(upper),
    tuningLegLower: leg(lower),
    // The two runs that end beside a valve are solid, so no open end shows.
    leadReturn: run([right, lower], valveSpacing, tuningZ),
    bellFeed: run([left, lower], rearZ, times(-1, valveSpacing)),
    bellBow: bowPiece(bow, {
      ...BRASS,
      at: [left, upper, rearZ],
      turn: axisTurn([0, -1, 0], [-1, 0, 0]),
      ferrules: true,
    }),
    bellTail: run([left, upper], rearZ, bellZ, { bore: inside }),
    bell: bellPiece(
      {
        foot: tubes(0.5),
        rim: times(0.5, bellDiameter),
        length: bellLength,
        wall: tubes(0.5 * (1 - bore)),
        flare: build.bell,
      },
      { ...BRASS, at: [left, upper, bellZ], turn: OBJECT_TURNS.Y_TO_POS_Z, rim: "bead" },
    ),
    mouthpiece: cupPiece(
      [
        { y: 0, radius: tubes(0.5 * mouthpiece.shank) },
        {
          y: tubes(mouthpiece.narrows * mouthpiece.length),
          radius: tubes(0.5 * mouthpiece.throat),
        },
        { y: tubes(mouthpiece.opens * mouthpiece.length), radius: tubes(0.5 * mouthpiece.back) },
        {
          y: tubes(mouthpiece.length),
          radius: tubes(0.5 * mouthpiece.rim),
          bore: tubes(0.5 * mouthpiece.cup),
        },
      ],
      { ...BRASS, at: [right, upper, pipeStart], turn: OBJECT_TURNS.Y_TO_NEG_Z },
    ),
    fingerHook: {
      ...BRASS,
      at: [right, plus(upper, tubes(hook.above)), times(hook.ahead, valveSpacing)],
      turn: OBJECT_TURNS.Y_TO_NEG_X_ROLL,
      shape: {
        type: "torus",
        radius: tubes(hook.radius),
        tube: tubes(hook.wire),
        arc: { from: 0, to: hook.arc },
        round: true,
      },
      volume: times(
        2 * Math.PI * Math.PI * (hook.arc / 360) * hook.radius * hook.wire * hook.wire,
        times(times(tubeDiameter, tubeDiameter), tubeDiameter),
      ),
    },
  };
  const moves: Record<string, IObjectPart.IMove> = {
    tuningSlide: {
      type: "slide",
      range: [0, draught],
      at: [right, middle, tuningZ],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    },
  };
  const sites: Record<string, IObjectPart.ISite> = {
    mouthpiece: {
      at: [right, upper, times(-0.5, length)],
      turn: OBJECT_TURNS.Y_TO_NEG_Z,
      surface: { type: "round", radius: tubes(0.5 * mouthpiece.rim) },
      matter: "steel",
    },
    leftGrip: bodyGrip(
      [0, middle, 0],
      "y+x",
      valveHeight,
      plus(times(0.5, valveDiameter), tubeDiameter),
      { matter: "steel" },
    ),
    // The sound leaves here.
    bell: {
      at: [left, upper, front],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      surface: { type: "round", radius: times(0.5, bellDiameter) },
    },
  };
  const buttonFoot: Measure = plus(casingTop, cap, valveTravel);
  const buttonHeight: Measure = valves(valve.button.height);
  const buttonTop: Measure = plus(buttonFoot, buttonHeight);
  for (const { id, place } of VALVES) {
    const z: Measure = times(place, valveSpacing);
    /** A round body of the valve from one height to another. */
    const round = (
      wide: number,
      from: Measure,
      high: Measure,
      more: Pick<Parameters<typeof rodPiece>[2], "bore" | "on"> &
        Partial<Pick<IObjectPart.IPiece, "matter" | "kgPerM3">> = {},
    ): IObjectPart.IPiece =>
      rodPiece(valves(wide / 2), high, {
        ...BRASS,
        ...more,
        at: [0, plus(from, times(0.5, high)), z],
      });
    Object.assign(pieces, {
      [`${id}Casing`]: round(1, cap, valveHeight, { bore: valves(valve.bore / 2) }),
      [`${id}BottomCap`]: round(valve.cap.width, 0, cap),
      [`${id}TopCap`]: round(valve.cap.width, casingTop, cap, { bore: valves(valve.cap.bore / 2) }),
      [`${id}Piston`]: round(valve.piston, plus(cap, valveTravel), less(valveHeight, valveTravel), {
        on: id,
      }),
      [`${id}Stem`]: round(valve.stem, casingTop, plus(cap, valveTravel), { on: id }),
      [`${id}Button`]: round(valve.button.width, buttonFoot, buttonHeight, { on: id }),
    } satisfies Record<string, IObjectPart.IPiece>);
    moves[id] = {
      type: "slide",
      range: [0, valveTravel],
      at: [0, buttonTop, z],
      turn: OBJECT_TURNS.Y_TO_NEG_Y,
    };
    sites[id] = {
      at: [0, buttonTop, z],
      surface: { type: "round", radius: valves(valve.button.width / 2) },
      matter: "steel",
      on: id,
    };
  }
  // Three fingers lie on the buttons and ride the middle one.
  sites["rightGrip"] = {
    at: [0, buttonTop, 0],
    surface: {
      type: "rectangle",
      width: valves(valve.button.width),
      depth: plus(times(2, valveSpacing), valves(valve.button.width)),
    },
    matter: "steel",
    on: "valve2",
  };
  return declareObjectPart({ kg, pieces: dressPieces(pieces, WIND_DRESS.trumpet), moves, sites });
}
