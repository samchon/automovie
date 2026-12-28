import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { HAIR_CARE_COLORS } from "../hair-care/HAIR_CARE_COLORS";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { turnedPiece } from "../object-parts/turnedPiece";

type Measure = IObjectPart.Measure;

/** Motor, fan and heating coil as one body, kilograms per cubic metre; an estimate. */
const MOTOR: number = 1400;

/** A pistol-grip dryer standing on its handle, its nozzle toward `+Z`. */
export function declareHairdryerPart(
  params: AutoMovieArchetypeHairCare.IDryerPartParams,
  reference: (typeof AutoMovieArchetypeHairCare.REFERENCE)["hairdryer"],
  stock: typeof AutoMovieArchetypeHairCare.DRYER_BUILD,
): IAutoMoviePartAssembly {
  const form = { ...stock, ...params.build };
  const colors = { ...HAIR_CARE_COLORS.hairdryer, ...params.colors };
  // How far the switch goes and where the handle stands change nothing of the mass.
  const { size, kg } = ownSizes(reference, { ...params, switchTravel: undefined }, [
    params.build,
    params.motorMass,
  ]);
  const { bodyLength, nozzleLength, handleLength, handleWidth, handleDepth } = size;
  const travel: Measure = params.switchTravel ?? reference.switchTravel;
  const body: Measure = scaled<string>(0.5, size.bodyDiameter);
  const nozzle: Measure = scaled<string>(0.5, size.nozzleDiameter);
  const axis: Measure = sum<string>(handleLength, body);
  const back: Measure = params.handleSetback ?? scaled<string>(0.3, bodyLength);
  const front: Measure = sum<string>(back, scaled<string>(0.5, handleDepth));
  const grille: Measure = scaled<string>(form.grilleBack, bodyLength);
  const motor: Measure = scaled<string>(form.motorEnd - form.grilleBack, bodyLength);
  const ring: Measure = scaled<string>(form.grilleRing, body);
  const wire: Measure = scaled<string>(form.grilleWire, body);
  const spoke: Measure = scaled<string>(form.grilleReach, body);
  const tall: Measure = sum<string>(handleLength, scaled<string>(form.root, body));
  const corner: Measure = scaled<string>(form.corner, handleWidth);
  const switchAt: Measure = scaled<string>(form.switchPlace, handleLength);
  const [wide, high, deep]: IObjectPart.Point = [
    scaled<string>(form.switchWidth, handleWidth),
    scaled<string>(form.switchHeight, handleLength),
    scaled<string>(form.switchDepth, handleDepth),
  ];
  const face: Measure = sum<string>(front, deep);
  const shell = { matter: "plastic", color: colors.body } as const;
  const steel = { matter: "steel", color: colors.dark } as const;
  const lengthwise = OBJECT_TURNS.Y_TO_POS_Z;
  const station = (along: number, outer: number, inner: number) => ({
    y: scaled<string>(along, bodyLength),
    radius: scaled<string>(outer, body),
    bore: scaled<string>(inner, body),
  });
  const section = (y: Measure) =>
    chamferedSection<string>(
      "xz",
      y,
      scaled<string>(0.5, handleWidth),
      scaled<string>(0.5, handleDepth),
      corner,
      { x: 0, other: back },
    );
  return declareObjectPart({
    kg,
    pieces: {
      housing: turnedPiece(
        [
          station(0, form.intake, form.intakeBore),
          station(form.shoulder, 1, form.bore),
          station(form.narrowing, 1, form.bore),
          { y: bodyLength, radius: nozzle, bore: scaled<string>(form.nozzleBore, nozzle) },
        ],
        { ...shell, at: [0, axis, 0], turn: lengthwise },
      ),
      nozzle: turnedPiece(
        [
          { y: 0, radius: nozzle, bore: scaled<string>(form.nozzleBore, nozzle) },
          {
            y: nozzleLength,
            radius: scaled<string>(form.tip, nozzle),
            bore: scaled<string>(form.tipBore, nozzle),
          },
        ],
        { matter: "plastic", color: colors.dark, at: [0, axis, bodyLength], turn: lengthwise },
      ),
      motor: rodPiece(scaled<string>(form.motor, body), motor, {
        ...steel,
        kgPerM3: MOTOR,
        ...(params.motorMass !== undefined ? { kg: params.motorMass } : {}),
        at: [0, axis, sum<string>(grille, scaled<string>(0.5, motor))],
        turn: lengthwise,
      }),
      grilleRing: {
        ...steel,
        at: [0, axis, grille],
        turn: lengthwise,
        shape: { type: "torus", radius: ring, tube: wire, sides: 6 },
        volume: product<string>(2 * Math.PI ** 2, ring, wire, wire),
      },
      ...Object.fromEntries(
        Array.from({ length: form.spokes }, (_, index) => {
          const bearing: number = (360 * index) / form.spokes;
          const [sine, cosine]: readonly [number, number] = [
            Math.sin((bearing * Math.PI) / 180),
            Math.cos((bearing * Math.PI) / 180),
          ];
          return [
            `grilleSpoke${index + 1}`,
            rodPiece(scaled<string>(form.spokeWire, body), spoke, {
              ...steel,
              at: [
                scaled<string>(-0.5 * sine, spoke),
                sum<string>(axis, scaled<string>(0.5 * cosine, spoke)),
                grille,
              ],
              turn: tilted("z", bearing),
            }),
          ];
        }),
      ),
      handle: {
        ...shell,
        shape: { type: "loft", outer: [section(0), section(tall)] },
        volume: product<string>(
          tall,
          difference<string>(
            product<string>(handleWidth, handleDepth),
            product<string>(2, corner, corner),
          ),
        ),
      },
      switchKey: boxPiece([wide, high, deep], {
        matter: "plastic",
        color: colors.switch,
        on: "powerSwitch",
        at: [0, switchAt, sum<string>(front, scaled<string>(0.5, deep))],
        bevel: scaled<string>(0.2, deep),
      }),
    },
    moves: {
      powerSwitch: { type: "slide", range: [0, travel], at: [0, switchAt, face] },
    },
    sites: {
      grip: bodyGrip(
        [0, scaled<string>(0.5, handleLength), back],
        "y-z",
        handleLength,
        scaled<string>(0.5, handleDepth),
        { matter: "plastic" },
      ),
      powerSwitchPush: {
        at: [0, switchAt, face],
        turn: BAR_LAYS["y+z"].site,
        surface: { type: "rectangle", width: high, depth: wide },
        matter: "plastic",
        on: "powerSwitch",
      },
      nozzle: {
        at: [0, axis, sum<string>(bodyLength, nozzleLength)],
        turn: lengthwise,
        surface: { type: "round", radius: scaled<string>(form.tipBore, nozzle) },
      },
      cordTail: {
        at: [0, 0, back],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "point" },
        matter: "plastic",
      },
    },
  });
}
