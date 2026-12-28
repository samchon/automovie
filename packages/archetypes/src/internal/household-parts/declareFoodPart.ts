import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeFood } from "../../models/props/household/AutoMovieArchetypeFood";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { FOOD_COLORS } from "../handheld-accessories/FOOD_COLORS";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { PROP_DRESSES } from "../prop-detail/PROP_DRESSES";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;
type Sizes = Readonly<Record<AutoMovieArchetypeFood.Dimension, Measure>>;

/** The mass of the USDA's drumstick, kilograms (FoodData Central 172373). */
const DRUMSTICK: number = 0.13;

/** Food that lies on the floor of its own space. */
export function declareFoodPart(
  params: AutoMovieArchetypeFood.IPartParams,
  tables: Pick<typeof AutoMovieArchetypeFood, "MODELS" | "REFERENCE" | "SIZES">,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeFood.Kind = params.kind ?? "bread";
  // A kind has only the sizes that its own form reads.
  const { size, kg } = ownSizes(
    {
      ...tables.SIZES[kind],
      ...tables.REFERENCE[kind],
      ...(kind === "apple" ? tables.MODELS.apple?.[params.model ?? "medium"] : {}),
      ...(kind === "drumstick" ? { mass: DRUMSTICK } : {}),
    } as Readonly<Record<AutoMovieArchetypeFood.Dimension, number>>,
    // How far a loaf is torn apart changes nothing of it.
    { ...params, tearTravel: undefined },
  );
  return declareObjectPart({
    kg,
    ...FORMS[kind](
      { ...size, tearTravel: params.tearTravel ?? size.tearTravel },
      { ...FOOD_COLORS, ...params.colors },
    ),
  });
}

const FORMS: Readonly<
  Record<
    AutoMovieArchetypeFood.Kind,
    (
      size: Sizes,
      colors: Readonly<Record<AutoMovieArchetypeFood.Colored, string>>,
    ) => Omit<IObjectPart, "kg">
  >
> = {
  bread: ({ length, width, height, tearTravel }, colors) => {
    const half: Measure = scaled<string>(0.5, length);
    const quarter: Measure = scaled<string>(0.25, length);
    const middle: Measure = scaled<string>(0.5, height);
    const loaf = (side: 1 | -1, on?: string): IObjectPart.IPiece =>
      boxPiece([half, height, width], {
        matter: "food",
        color: colors.bread,
        at: [scaled<string>(side, quarter), middle, 0],
        bevel: scaled<string>(0.12, height),
        ...(on !== undefined ? { on } : {}),
      });
    const above = (x: Measure, on?: string): IObjectPart.ISite => ({
      at: [x, height, 0],
      turn: OBJECT_TURNS.X_TO_POS_Z,
      surface: {
        type: "rectangle",
        width: scaled<string>(0.8, width),
        depth: scaled<string>(0.5, half),
      },
      matter: "food",
      ...(on !== undefined ? { on } : {}),
    });
    return {
      pieces: dressPieces({ half: loaf(-1), torn: loaf(1, "tear") }, [
        [/./, APPARATUS_DRESSES.cushionY],
      ]),
      moves: {
        tear: {
          type: "slide",
          at: [quarter, middle, 0],
          turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
          range: [0, tearTravel],
        },
      },
      sites: {
        grip: above(0),
        supportGrip: above(scaled<string>(-1, quarter)),
        tearGrip: above(quarter, "tear"),
        bite: biteAt(scaled<string>(-1, half), middle),
      },
    };
  },
  apple: ({ diameter, stalkLength, stalkDiameter }, colors) => {
    const radius: Measure = scaled<string>(0.5, diameter);
    return {
      pieces: dressPieces(
        {
          flesh: ballPiece(radius, {
            matter: "food",
            color: colors.apple,
            at: [0, radius, 0],
          }),
          stalk: rodPiece(scaled<string>(0.5, stalkDiameter), stalkLength, {
            matter: "wood",
            color: colors.stalk,
            at: [0, sum<string>(diameter, scaled<string>(0.5, stalkLength)), 0],
          }),
        },
        [...PROP_DETAILS.food, [/^stalk$/, ROUND_DRESSES.bar]],
      ),
      sites: {
        grip: bodyGrip([0, radius, 0], "y-x", radius, radius, { matter: "food" }),
        bite: {
          at: [0, radius, radius],
          turn: OBJECT_TURNS.Y_TO_POS_Z,
          surface: { type: "point" },
          matter: "food",
        },
      },
    };
  },
  drumstick: ({ length, diameter, knuckleLength, knuckleDiameter }, colors) => {
    const radius: Measure = scaled<string>(0.5, diameter);
    const bone: Measure = scaled<string>(0.5, knuckleDiameter);
    const end: Measure = scaled<string>(-0.5, length);
    const meat: Measure = difference<string>(length, knuckleLength);
    const from: Measure = sum<string>(end, meat);
    const middle: Measure = sum<string>(from, scaled<string>(0.5, knuckleLength));
    const station = (along: number, across: number) => ({
      y: scaled<string>(along, meat),
      radius: scaled<string>(across, radius),
    });
    return {
      pieces: dressPieces(
        {
          // Thickest a third along and drawn in toward the bone.
          meat: turnedPiece(
            [
              station(0, 0.5),
              station(0.12, 0.86),
              station(0.33, 1),
              station(0.65, 0.84),
              { y: meat, radius: bone },
            ],
            {
              matter: "food",
              color: colors.drumstick,
              at: [end, radius, 0],
              turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
            },
          ),
          knuckle: rodPiece(bone, knuckleLength, {
            matter: "food",
            color: colors.knuckle,
            at: [middle, radius, 0],
            turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
          }),
        },
        [...PROP_DETAILS.food, [/^knuckle$/, PROP_DRESSES.ballEnded]],
      ),
      sites: {
        grip: bodyGrip([middle, radius, 0], "x+y", knuckleLength, bone, { matter: "food" }),
        bite: biteAt(end, radius),
      },
    };
  },
};

/** The end toward `-X`, brought to the mouth. */
function biteAt(x: Measure, y: Measure): IObjectPart.ISite {
  return {
    at: [x, y, 0],
    turn: OBJECT_TURNS.Y_TO_NEG_X,
    surface: { type: "point" },
    matter: "food",
  };
}
