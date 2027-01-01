import { HEADPHONES_REFERENCE } from "./HEADPHONES_REFERENCE";
import type { IAutoMovieModelCoupling, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHeadphones } from "../../../../templates/props/AutoMovieArchetypeHeadphones";
import { difference } from "../authored-measures/difference";
import { MEASURE } from "../authored-measures/MEASURE";
import { scaled } from "../authored-measures/scaled";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { HEADPHONES_BUILD } from "../headphones/HEADPHONES_BUILD";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ellipsePoints } from "../object-parts/ellipsePoints";
import { ownSizes } from "../object-parts/ownSizes";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { followingJoint } from "../part-templates/followingJoint";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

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
  params: AutoMovieArchetypeHeadphones.IPartParams = {},
): IAutoMoviePartAssembly {
  const references: typeof AutoMovieArchetypeHeadphones.REFERENCE = HEADPHONES_REFERENCE;
  const { kind = "overEar", spread } = params;
  const pads = params.pads ?? (kind === "overEar" ? "ring" : "flat");
  const build: AutoMovieArchetypeHeadphones.IBuild = { ...HEADPHONES_BUILD, ...params.build };
  const { size, kg } = ownSizes(references[kind], params, [
    params.pads,
    params.padThickness,
    params.crownPad,
    params.build,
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
  const padding = { matter: "fabric", kgPerM3: scaled<never>(build.foam, HOUSING[kind]) } as const;

  // Full angles between opposite pivots, in degrees. A flexible band has five
  // moving joints on either side of its fixed crown link.
  const spans = spread === undefined
    ? [0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180]
    : [0, 30, 60, 90, 120, 150, 180];
  const links = spans.length - 1;
  const arch = ellipsePoints("headphoneBand");
  const pivots = spans.map((span, index) =>
    arch.at(`pivot${index}`, rise, armX, times(0.5, span)),
  );
  const edge = arch.at("paddingEdge", rise, armX, times(0.5, build.crown));
  const groups: IObjectPart.IGroup[] = [];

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
    const point = (pivot: (typeof pivots)[number]): IObjectPart.Point => [
      times(sign, pivot.y),
      plus(archY, pivot.x),
      0,
    ];
    const joint = (index: number): IObjectPart.Point => point(pivots[index]!);
    let on: string | undefined = crowned;
    for (let index: number = 0; index < links; ++index) {
      if (spread !== undefined && index > 0) {
        const name: string = left && index === 1 ? "spread" : `spread${side}${index}`;
        moves[name] = {
          type: "hinge",
          range: [0, MEASURE.over(90, less(links, 1))],
          ...(name !== "spread" ? {} : {
            stop: {
              // The pad moves with all five bends at the resting arm length.
              coupledOn: `spreadLeft${links - 1}`,
              point: [padX, cup, 0] as IObjectPart.Point,
              plane: {
                at: [plus(padX, spread), cup, 0] as IObjectPart.Point,
                turn: OBJECT_TURNS.Y_TO_NEG_X,
              },
            },
          }),
          at: joint(index),
          turn: widen,
          on,
          ...(name === "spread" ? {} : { drive: "follower" }),
        };
        if (name !== "spread") couplings.push(followingJoint(name, "spread", 1));
        if (!left) alike.push([index === 1 ? "spread" : `spreadLeft${index}`, name]);
        on = name;
      }
      // The padding may cover all, some or none of this span. Both portions ride the same link.
      const covered = AutoMovieArchetypeMeasure.gt<never>(build.crown, spans[index]!);
      const short = AutoMovieArchetypeMeasure.gt<never>(spans[index + 1]!, build.crown);
      const span = (
        enabled: IAutoMovieModelDeclaration.IExpression<never>,
        portion: Readonly<Record<string, IObjectPart.IPiece>>,
      ): void => {
        groups.push({
          enabled,
          count: { name: "link", value: 1, least: 1, reason: "Each span has one link." },
          index: "link",
          atFirst: { pieces: dressPieces(portion, PROP_DETAILS.headphones) },
        });
      };
      const link = (end: IObjectPart.Point) => ({
        [`band${side}${index}`]: rodBetween(band, end, joint(index), { ...shell, on }),
      });
      const padOnLink = (end: IObjectPart.Point) => ({
        [`crownPad${side}${index}`]: rodBetween(crownPad, end, joint(index), {
          ...padding, bore: band, on,
        }),
      });
      const next = joint(index + 1);
      span(difference<never>(1, covered), link(next));
      span(difference<never>(1, short), { ...link(next), ...padOnLink(next) });
      span(scaled<never>(covered, short), {
        ...link(point(edge)),
        ...padOnLink(point(edge)),
        [`bareBand${side}`]: rodBetween(band, next, point(edge), { ...shell, on }),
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
        ? { ...cushion, shape: { type: "torus", radius: less(cup, pad), tube: pad, round: true } }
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
  return arch.bind(declareObjectPart({
    kg,
    pieces: dressPieces(pieces, PROP_DETAILS.headphones),
    groups,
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
  }));
}
