import type { IAutoMovieModelCoupling, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWallClock } from "../../models/props/household/AutoMovieArchetypeWallClock";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { FIXTURE_DRESSES } from "../fixture-detail/FIXTURE_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";

import { PROP_DRESSES } from "../prop-detail/PROP_DRESSES";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { WALL_CLOCK_COLORS } from "../wall-clock/WALL_CLOCK_COLORS";

type Measure = IObjectPart.Measure;
type Hand = "hour" | "minute" | "second";

/** The dial stands for a thin plate over a hollow case and its movement, kilograms per cubic metre. */
const MOVEMENT: number = 200;

/** Estimated lesser sizes: the dial's height by the depth of the case, the rest by its diameter. */
const SHARES = {
  dialHeight: 0.6,
  markLength: 0.06,
  markWidth: 0.015,
  hourWidth: 0.03,
  minuteWidth: 0.02,
  secondWidth: 0.006,
  arborDiameter: 0.04,
} as const;

/** The hands from the dial outward, with the turns of the second hand for one of each. */
const HANDS = [
  { hand: "hour", turns: 720 },
  { hand: "minute", turns: 60 },
  { hand: "second", turns: 1 },
] as const satisfies readonly { readonly hand: Hand; readonly turns: number }[];

/** A round clock with its back on the wall, whose second hand drives the other two. */
export function declareWallClockPart(
  params: AutoMovieArchetypeWallClock.IPartParams,
  reference: typeof AutoMovieArchetypeWallClock.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      diameter: reference.diameter,
      depth: reference.depth,
      rim: reference.rim,
      hourLength: reference.hourLength,
      minuteLength: reference.minuteLength,
      secondLength: reference.secondLength,
      handThickness: reference.handThickness,
      mass: reference.mass,
    },
    params,
    [
      params.dialHeight,
      params.arborDiameter,
      params.handGap,
      params.hourWidth,
      params.minuteWidth,
      params.secondWidth,
    ],
  );
  const colors = { ...WALL_CLOCK_COLORS, ...params.colors };
  const { diameter, depth, handThickness } = size;
  const share = (name: Exclude<keyof typeof SHARES, "dialHeight">): Measure =>
    params[name] ?? scaled<string>(SHARES[name], diameter);
  const radius: Measure = scaled<string>(0.5, diameter);
  const inner: Measure = difference<string>(radius, size.rim);
  const dial: Measure = params.dialHeight ?? scaled<string>(SHARES.dialHeight, depth);
  const gap: Measure = params.handGap ?? handThickness;
  const layer: Measure = sum<string>(gap, handThickness);
  const plastic = { matter: "plastic", turn: OBJECT_TURNS.Y_TO_POS_Z } as const;
  const markLength: Measure = share("markLength");
  const markAt: Measure = difference<string>(inner, scaled<string>(0.5, markLength));
  const pieces: Record<string, IObjectPart.IPiece> = {
    case: rodPiece(radius, depth, {
      ...plastic,
      color: colors.case,
      bore: inner,
      at: [0, 0, scaled<string>(0.5, depth)],
    }),
    dial: rodPiece(inner, dial, {
      ...plastic,
      color: colors.dial,
      kgPerM3: MOVEMENT,
      at: [0, 0, scaled<string>(0.5, dial)],
    }),
    arbor: rodPiece(scaled<string>(0.5, share("arborDiameter")), scaled<string>(3, layer), {
      matter: "steel",
      color: colors.arbor,
      at: [0, 0, sum<string>(dial, scaled<string>(1.5, layer))],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    }),
  };
  const mark: IObjectPart.IPiece = {
    ...boxPiece([share("markWidth"), markLength, handThickness], {
      matter: "plastic",
      color: colors.marks,
      drawn: true,
      at: [0, 0, sum<string>(dial, scaled<string>(0.5, handThickness))],
      mount: [0, scaled<string>(-1, markAt), 0],
      turns: [{ axis: "z", degrees: scaled<string>(-30, { dimension: "{hour}" }) }],
    }),
    drawing: FIXTURE_DRESSES.keyFront,
  };
  const moves: Record<string, IObjectPart.IMove> = {};
  const couplings: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] = [];
  for (const [index, { hand, turns }] of HANDS.entries()) {
    const move: string = `${hand}Hand`;
    const long: Measure = size[`${hand}Length`];
    const face: Measure = sum<string>(dial, scaled<string>(sum<never>(index, 1), layer));
    pieces[`${hand}Pointer`] = boxPiece([share(`${hand}Width`), long, handThickness], {
      matter: "aluminium",
      color: colors[hand],
      on: move,
      at: [
        0,
        scaled<string>(0.5, long),
        difference<string>(face, scaled<string>(0.5, handThickness)),
      ],
    });
    moves[move] = {
      type: "hinge",
      range: "endless",
      at: [0, 0, face],
      turn: OBJECT_TURNS.Y_TO_NEG_Z,
      ...(turns > 1 ? { drive: "follower" as const } : {}),
    };
    if (turns > 1)
      couplings.push({
        type: "sum",
        id: `${hand}Gear`,
        terms: [
          { coordinate: { of: move }, factor: 1 },
          { coordinate: { of: "secondHand" }, factor: quotient(-1, turns) },
        ],
        range: { least: 0, most: 0 },
      });
  }
  return declareObjectPart({
    kg,
    pieces: dressPieces(pieces, [
      [/^case$/, ROUND_DRESSES.ring],
      [/^arbor$/, PROP_DRESSES.button],
      [/Pointer$/, JOINERY_DRESSES.board],
    ]),
    groups: [{
      index: "hour",
      count: { name: "hours", value: 12, least: 1, reason: "One dial mark for each hour." },
      each: { pieces: { "mark{hour}": mark } },
    }],
    moves,
    sites: {
      wall: {
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "round", radius },
        matter: "plastic",
      },
    },
    rig: { couplings },
  });
}
