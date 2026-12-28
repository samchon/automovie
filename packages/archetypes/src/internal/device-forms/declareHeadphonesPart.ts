import type { IAutoMovieModelCoupling, IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHeadphones } from "../../models/props/instrument/AutoMovieArchetypeHeadphones";
import { MEASURE } from "../authored-measures/MEASURE";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { HEADPHONES_BUILD } from "../headphones/HEADPHONES_BUILD";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { followingJoint } from "../part-templates/followingJoint";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { torusPiece } from "../stand-forms/torusPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times, over, sine, cosine } = MEASURE;

/**
 * Density of the cups with a driver and its magnet in them, and of the band, kg/m³. With it
 * each reference pair has its reference mass.
 */
const HOUSING = { overEar: 601, onEar: 967 } as const;

/** The two sides, the wearer's left toward `+X`, with the turns out of and into the head. */
const SIDES = [
  {
    side: "Left",
    sign: 1,
    lay: "y+x",
    inward: OBJECT_TURNS.Y_TO_NEG_X,
    swivel: OBJECT_TURNS.Y_TO_NEG_Y,
    widen: OBJECT_TURNS.Y_TO_POS_Z,
  },
  {
    side: "Right",
    sign: -1,
    lay: "y-x",
    inward: OBJECT_TURNS.Y_TO_POS_X,
    swivel: OBJECT_TURNS.IDENTITY,
    widen: OBJECT_TURNS.Y_TO_NEG_Z,
  },
] as const;

/**
 * Headphones standing on their cups. A stiff band slides up out of two arms that stand on the
 * cups. With `spread` the band opens by equal turns of its links, and the arms slide down out
 * of its two ends.
 */
export function declareHeadphonesPart(
  params: AutoMovieArchetypeHeadphones.IPartParams,
  references: typeof AutoMovieArchetypeHeadphones.REFERENCE,
): IAutoMoviePartAssembly {
  const { kind = "overEar", spread } = params;
  const pads = params.pads ?? (kind === "overEar" ? "ring" : "flat");
  const build: AutoMovieArchetypeHeadphones.IBuild = { ...HEADPHONES_BUILD, ...params.build };
  const { size, kg } = ownSizes(references[kind], params, [
    params.pads,
    params.padThickness,
    params.crownPad,
  ]);
  const { width, cupDiameter, cupDepth, bandHeight, bandThickness: band, stretch } = size;
  const padThickness: Measure = params.padThickness ?? times(0.25, cupDiameter);
  const crownPad: Measure = params.crownPad ?? times(1.5, band);
  const cup: Measure = times(0.5, cupDiameter);
  const pad: Measure = times(0.5, padThickness);
  const padX: Measure = times(0.5, width);
  const armX: Measure = plus(padX, padThickness, times(0.5, cupDepth));
  const arm: Measure = times(build.arm, band);
  const archY: Measure = plus(cupDiameter, times(2, stretch));
  const rise: Measure = less(bandHeight, times(2, stretch));
  const top: Measure = plus(cupDiameter, bandHeight);
  const shell = { matter: "plastic", kgPerM3: HOUSING[kind] } as const;
  const padding = { matter: "fabric", kgPerM3: build.foam * HOUSING[kind] } as const;

  /** Straight links of half the arch. The highest one stays where it is on a band that opens. */
  const links: number = spread === undefined ? 12 : 6;
  const step: number = 90 / links;
  const padded: number = Math.round(build.crown / 2 / step);
  /** The height of a joint of the arch, counted down from its top. */
  const jointY = (joint: number): Measure =>
    plus(archY, times(cosine(joint * step), rise));
  // A small turn at a joint carries the ear pads outward by their depth under it.
  const levers: Measure = Array.from({ length: links - 1 }, (_, joint) =>
    less(jointY(joint + 1), cup),
  ).reduce((left, right) => plus(left, right), 0);

  const pieces: Record<string, IObjectPart.IPiece> = {};
  const moves: Record<string, IObjectPart.IMove> = {};
  const sites: Record<string, IObjectPart.ISite> = {};
  const couplings: IAutoMovieModelCoupling[] = [];
  const alike: [string, string][] = [];
  if (spread === undefined)
    moves["headbandStretch"] = { type: "slide", range: [0, stretch], at: [0, top, 0] };
  const crowned: string | undefined = spread === undefined ? "headbandStretch" : undefined;

  for (const { side, sign, lay, inward, swivel, widen } of SIDES) {
    const left: boolean = sign === 1;
    const joint = (index: number): IObjectPart.Point => [
      times(sign, times(sine(index * step), armX)),
      jointY(index),
      0,
    ];
    let on: string | undefined = crowned;
    for (let index: number = 0; index < links; ++index) {
      if (spread !== undefined && index > 0) {
        const name: string = left && index === 1 ? "spread" : `spread${side}${index}`;
        moves[name] = {
          type: "hinge",
          range: [0, times(180 / Math.PI, over(spread, levers))],
          at: joint(index),
          turn: widen,
          on,
          ...(name === "spread" ? {} : { drive: "follower" }),
        };
        if (name !== "spread") couplings.push(followingJoint(name, "spread", 1));
        if (!left) alike.push([index === 1 ? "spread" : `spreadLeft${index}`, name]);
        on = name;
      }
      const ends = [joint(index + 1), joint(index)] as const;
      pieces[`band${side}${index}`] = rodBetween(band, ...ends, { ...shell, on });
      if (index < padded)
        pieces[`crownPad${side}${index}`] = rodBetween(crownPad, ...ends, {
          ...padding,
          bore: band,
          on,
        });
    }
    const sleeve: Measure = times(build.sleeve, stretch);
    pieces[`sleeve${side}`] = rodPiece(band, sleeve, {
      ...shell,
      bore: arm,
      at: [times(sign, armX), less(archY, times(0.5, sleeve)), 0],
      on,
    });

    if (spread !== undefined) {
      const name: string = left ? "headbandStretch" : "headbandStretchRight";
      moves[name] = {
        type: "slide",
        range: [0, stretch],
        at: [times(sign, armX), archY, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        on,
        ...(left ? {} : { drive: "follower" }),
      };
      on = name;
    }
    const held: string | undefined = spread === undefined ? undefined : on;
    const foot: Measure = less(cupDiameter, band);
    pieces[`arm${side}`] = rodPiece(arm, less(archY, foot), {
      matter: "steel",
      at: [times(sign, armX), times(0.5, plus(foot, archY)), 0],
      on: held,
    });
    const turning: string = left ? "cupSwivel" : "cupSwivelRight";
    moves[turning] = {
      type: "hinge",
      range: [0, size.swivel],
      at: [times(sign, armX), cupDiameter, 0],
      turn: swivel,
      on: held,
      ...(left ? {} : { drive: "follower" }),
    };
    const [outer, next, ...more] = build.shell.map(({ at, radius }) => ({
      y: times(at, cupDepth),
      radius: times(radius, cup),
    }));
    pieces[`cup${side}`] = turnedPiece([outer!, next!, ...more], {
      ...shell,
      at: [times(sign, plus(padX, padThickness, cupDepth)), cup, 0],
      turn: inward,
      on: turning,
    });
    const cushion = {
      ...padding,
      at: [times(sign, plus(padX, pad)), cup, 0] as IObjectPart.Point,
      turn: inward,
      on: turning,
    };
    pieces[`cushion${side}`] =
      pads === "ring"
        ? torusPiece(less(cup, pad), pad, cushion)
        : rodPiece(less(cup, pad), padThickness, cushion);
    const name = left ? "left" : "right";
    sites[`${name}Cup`] = bodyGrip([times(sign, armX), cup, 0], lay, cup, cup, {
      matter: "plastic",
      on: turning,
    });
    sites[`${name}EarSeat`] = {
      at: [times(sign, padX), cup, 0],
      turn: inward,
      surface: { type: "round", radius: less(cup, pad) },
      matter: "fabric",
      on: turning,
    };
  }

  couplings.push(followingJoint("cupSwivelRight", "cupSwivel", 1));
  if (spread !== undefined) {
    couplings.push(followingJoint("headbandStretchRight", "headbandStretch", 1));
    alike.push(["headbandStretch", "headbandStretchRight"]);
  }
  return declareObjectPart({
    kg,
    pieces: dressPieces(pieces, PROP_DETAILS.headphones),
    moves,
    sites: {
      ...sites,
      headWear: {
        at: [0, less(top, crownPad), 0],
        turn: OBJECT_TURNS.X_TO_POS_Z_DOWN,
        surface: { type: "point" },
        matter: "fabric",
        on: crowned,
      },
      // The band lies behind the neck there, so the neck runs along the front.
      neckWear: {
        at: [0, cupDiameter, 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "point" },
      },
      headband: bodyGrip([0, top, 0], "x+y", armX, crownPad, { matter: "fabric", on: crowned }),
    },
    rig: {
      couplings,
      symmetries: sidesAlike([
        ...alike,
        ["cupSwivel", "cupSwivelRight"],
        ["leftCup", "rightCup"],
        ["leftEarSeat", "rightEarSeat"],
      ]),
    },
  });
}
