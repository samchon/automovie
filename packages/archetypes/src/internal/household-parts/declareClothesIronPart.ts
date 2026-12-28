import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeIroningSet } from "../../models/props/household/AutoMovieArchetypeIroningSet";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { IRONING_SET_COLORS } from "../ironing-set/IRONING_SET_COLORS";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { rodPiece } from "../object-parts/rodPiece";
import { PROP_DRESSES } from "../prop-detail/PROP_DRESSES";

type Measure = IObjectPart.Measure;

/**
 * Densities as a whole, kilograms per cubic metre: a steel-faced sole of cast aluminium, and a
 * shell round its water tank. The shell's is an estimate.
 */
const SHARES = { sole: 2700, shell: 500 } as const;

/** Turn of the heat dial where the author states none, degrees. Estimated. */
const DIAL_TURN: number = 270;

/** A steam iron on its sole, its nose toward `+Z`, with its button and its heat dial. */
export function declareClothesIronPart(
  params: AutoMovieArchetypeIroningSet.IIronPartParams,
  reference: (typeof AutoMovieArchetypeIroningSet.REFERENCE)["clothesIron"],
  stock: typeof AutoMovieArchetypeIroningSet.IRON_BUILD,
): IAutoMoviePartAssembly {
  const form = { ...stock, ...params.build };
  const colors = { ...IRONING_SET_COLORS.clothesIron, ...params.colors };
  // How far the button goes changes nothing of the mass.
  const { size, kg } = ownSizes(reference, { ...params, buttonTravel: undefined }, [
    params.build,
    params.heelWidth,
  ]);
  const { soleLength: length, soleWidth: width, soleThickness: sole } = size;
  const { bodyHeight: body, handleHeight: rise, dialDiameter: dial } = size;
  const travel: Measure = params.buttonTravel ?? reference.buttonTravel;
  const heelWidth: Measure = params.heelWidth ?? scaled<string>(0.72, width);
  const buttonAt: Measure = params.buttonAhead ?? scaled<string>(0.05, length);
  const dialAt: Measure = scaled<string>(-1, params.dialBehind ?? scaled<string>(0.08, length));
  const radius: Measure = scaled<string>(0.5, size.handleDiameter);
  const button: Measure = scaled<string>(0.5, size.buttonDiameter);
  const half: Measure = scaled<string>(0.5, length);
  const heel: Measure = scaled<string>(-1, half);
  const shoulder: Measure = sum<string>(sole, body);
  const bar: Measure = sum<string>(shoulder, rise);
  const heelHeight: Measure = sum<string>(sum<string>(body, rise), radius);
  const heelCrown: Measure = scaled<string>(form.heel.crown, heelHeight);
  const heelDepth: Measure = scaled<string>(form.heel.deep, length);
  const front: Measure = scaled<string>(form.bar.front, length);
  const foot: Measure = scaled<string>(form.bar.foot, length);
  const buttonTop: Measure = sum<string>(
    sum<string>(bar, radius),
    scaled<string>(form.button, travel),
  );
  const buttonHeight: Measure = difference<string>(buttonTop, bar);
  const dialHeight: Measure = scaled<string>(form.dial, dial);
  // A hand closes round the bar between the heel plate and the button.
  const palmBack: Measure = sum<string>(heel, heelDepth);
  const palmFront: Measure = difference<string>(buttonAt, button);

  /** The edge of the sole from its left heel round the nose, in shares of half its width and its length. */
  const edge: readonly AutoMovieArchetypeIroningSet.IIronPoint[] = [
    ...form.plan,
    { across: 0, along: 1 },
    ...form.plan.map(({ across, along }) => ({ across: -across, along })).reverse(),
  ];
  const across = (share: number): Measure => scaled<string>(0.5 * share, width);
  // The sole lies on its back, so the front is at the lower end of its own plane.
  const back = (share: number): Measure => difference<string>(half, scaled<string>(share, length));
  const plane: number = areaOf(edge);
  const level = (y: Measure, { wide, long }: AutoMovieArchetypeIroningSet.IIronLevel) =>
    edge.map((point) => ({
      x: across(point.across * wide),
      y,
      z: scaled<string>(point.along * long - form.back, length),
    }));
  const plastic = { matter: "plastic", color: colors.shell } as const;

  return declareObjectPart({
    kg,
    pieces: {
      soleplate: {
        matter: "steel",
        color: colors.sole,
        kgPerM3: SHARES.sole,
        at: [0, scaled<string>(0.5, sole), 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        shape: {
          type: "extrusion",
          outer: edge.map((point) => ({ x: across(point.across), y: back(point.along) })),
          depth: sole,
        },
        volume: product<string>(plane, width, length, sole),
      },
      body: {
        ...plastic,
        kgPerM3: SHARES.shell,
        shape: {
          type: "loft",
          outer: [
            level(sole, form.foot),
            level(sum<string>(sole, scaled<string>(form.waist.up, body)), form.waist),
            level(shoulder, form.top),
          ],
        },
        // The section in its middle height stands for it in the share of the mass.
        volume: product<string>(plane * form.waist.wide * form.waist.long, width, length, body),
      },
      heelPlate: {
        ...plastic,
        at: [0, sole, sum<string>(heel, scaled<string>(0.5, heelDepth))],
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled<string>(-0.5, heelWidth), y: 0 },
            { x: scaled<string>(0.5, heelWidth), y: 0 },
            {
              center: { x: 0, y: difference<string>(heelHeight, heelCrown) },
              radii: { x: scaled<string>(0.5, heelWidth), y: heelCrown },
              from: 0,
              to: 180,
            },
          ],
          depth: heelDepth,
        },
        volume: product<string>(
          heelWidth,
          heelDepth,
          difference<string>(heelHeight, scaled<string>(1 - Math.PI / 4, heelCrown)),
        ),
      },
      handle: {
        matter: "plastic",
        color: colors.grip,
        shape: {
          type: "path",
          radius,
          round: true,
          points: [
            // The bar's round end lies in the heel plate and not beyond it.
            { x: 0, y: bar, z: sum<string>(heel, radius) },
            { x: 0, y: bar, z: front },
            { x: 0, y: sum<string>(shoulder, scaled<string>(form.bar.bend, rise)), z: foot },
            { x: 0, y: shoulder, z: foot },
          ],
        },
        volume: product<string>(Math.PI, radius, radius, sum<string>(sum<string>(half, foot), rise)),
      },
      button: rodPiece(button, buttonHeight, {
        matter: "plastic",
        color: colors.button,
        on: "steamButton",
        at: [0, sum<string>(bar, scaled<string>(0.5, buttonHeight)), buttonAt],
        drawing: PROP_DRESSES.button,
      }),
      dialKnob: rodPiece(scaled<string>(0.5, dial), dialHeight, {
        matter: "plastic",
        color: colors.dial,
        on: "dial",
        at: [0, sum<string>(shoulder, scaled<string>(0.5, dialHeight)), dialAt],
        drawing: ROUND_DRESSES.knurled,
      }),
      dialMark: {
        ...boxPiece(
          [
            scaled<string>(form.mark.wide, dial),
            scaled<string>(form.mark.high, dial),
            scaled<string>(form.mark.long, dial),
          ],
          {
            matter: "plastic",
            color: colors.mark,
            on: "dial",
            at: [
              0,
              sum<string>(shoulder, scaled<string>(form.dial + 0.5 * form.mark.high, dial)),
              sum<string>(dialAt, scaled<string>(0.5 * form.mark.long, dial)),
            ],
          },
        ),
        drawing: JOINERY_DRESSES.board,
      },
    },
    moves: {
      steamButton: {
        type: "slide",
        range: [0, travel],
        at: [0, buttonTop, buttonAt],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
      },
      dial: {
        type: "hinge",
        range: [0, params.dialTurn ?? DIAL_TURN],
        at: [0, sum<string>(shoulder, dialHeight), dialAt],
      },
    },
    sites: {
      grip: bodyGrip(
        [0, bar, scaled<string>(0.5, sum<string>(palmBack, palmFront))],
        "z+y",
        difference<string>(palmFront, palmBack),
        radius,
        { matter: "plastic" },
      ),
      soleplate: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: {
          type: "patch",
          outline: edge.map((point) => ({ x: across(point.across), z: back(point.along) })),
        },
        matter: "steel",
      },
      heelRest: {
        at: [0, scaled<string>(0.5, bar), heel],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "rectangle", width: heelWidth, depth: bar },
        matter: "plastic",
      },
      steamButtonPush: {
        at: [0, buttonTop, buttonAt],
        surface: { type: "round", radius: button },
        matter: "plastic",
        on: "steamButton",
      },
    },
  });
}

/** Area inside the sole's edge, of its width times its length. */
function areaOf(edge: readonly AutoMovieArchetypeIroningSet.IIronPoint[]): number {
  let twice: number = 0;
  edge.forEach(({ across, along }, index) => {
    const next: AutoMovieArchetypeIroningSet.IIronPoint = edge[(index + 1) % edge.length]!;
    twice += across * next.along - next.across * along;
  });
  // Half of it is the area, and `across` counts half widths.
  return Math.abs(twice) / 4;
}
