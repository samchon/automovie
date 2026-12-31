import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";

import type { AutoMovieArchetypeKettlebell } from "../../../../templates/gym/AutoMovieArchetypeKettlebell";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { LOAD_COLORS } from "../load-models/LOAD_COLORS";
import { LOAD_DRESSES } from "../load-models/LOAD_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { forwarded } from "../part-templates/mechanism/forwarded";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";

type Measure = IStandingBodies.Measure;
type Dimension = "height" | "diameter" | "handleDiameter" | "window" | "base" | "massKg"
  | "radius" | "beside" | "hornRise" | "footRadius" | "footDrop";

/**
 * A ball with its lowest point over the origin and a level handle on two horns over its top.
 *
 * With a `base` it stands on a flat disc that reaches up to where the ball is as wide. The
 * ball takes what the steel of the handle, the horns and the foot leaves of the weight.
 */
export function declareKettlebellPart(
  input: AutoMovieArchetypeKettlebell.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    height = 0.28,
    diameter = 0.21,
    handleDiameter = 0.032,
    window = 0.12,
    base: foot = 0.11,
    massKg = 16,
    material = "steel",
  } = input;
  const draw = AutoMovieArchetypeDraw.draw<Dimension>({
    family: "kettlebell",
    unseeded: "midpoint",
    units: {
      height: "m", diameter: "m", handleDiameter: "m", window: "m", massKg: "kg",
      radius: "m", beside: "m", hornRise: "m", base: "m", footRadius: "m", footDrop: "m",
    },
    laws: {
      radius: { operator: "*", left: 0.5, right: { dimension: "diameter" } },
      beside: {
        operator: "*", left: 0.5,
        right: { operator: "+", left: { dimension: "window" }, right: { dimension: "handleDiameter" } },
      },
      hornRise: { type: "offset", distance: "radius", perpendicular: "beside", sense: "positive" },
      ...(foot === false ? {} : {
        footRadius: { operator: "*", left: 0.5, right: { dimension: "base" } },
        footDrop: { type: "offset", distance: "radius", perpendicular: "footRadius", sense: "positive" },
      }),
    },
  });
  const bindings: Record<string, IAutoMovieModelDeclaration.IExpression<string>> = {
    height, diameter, handleDiameter, window, massKg, ...(foot === false ? {} : { base: foot }),
  };
  const size: Readonly<Record<Dimension, Measure>> = {
    height: { dimension: "height" }, diameter: { dimension: "diameter" },
    handleDiameter: { dimension: "handleDiameter" }, window: { dimension: "window" },
    base: { dimension: "base" }, massKg: { dimension: "massKg" }, radius: { dimension: "radius" },
    beside: { dimension: "beside" }, hornRise: { dimension: "hornRise" },
    footRadius: { dimension: "footRadius" }, footDrop: { dimension: "footDrop" },
  };
  const built = castBell(size, material, foot !== false, input.colors);
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(built, { draw, bindings }) },
    joins: {},
    ...forwarded("drawn", built),
  });
}

function castBell(
  { height, handleDiameter, window, massKg, radius, beside, hornRise, footRadius, footDrop }:
    Readonly<Record<Dimension, Measure>>,
  material: string,
  flat: boolean,
  paint: AutoMovieArchetypeKettlebell.IPartParams["colors"],
): IAutoMoviePartAssembly {
  const colors = { ...LOAD_COLORS.kettlebell, ...paint };
  const slim: Measure = MEASURE.times(0.5, handleDiameter);
  /** Heights of the handle's middle and of its underside. */
  const level: Measure = MEASURE.less(height, slim);
  const under: Measure = MEASURE.less(height, handleDiameter);
  const root: Measure = MEASURE.plus(radius, hornRise);
  const bare: Measure = MEASURE.less(under, root);
  const piece = (
    name: string,
    place: Pick<IStandingBodies.ISolid, "shape" | "at" | "turn">,
  ): IStandingBodies.IWeighed => ({
    ...place,
    material,
    color: name === "foot" ? colors.body : colors.handle,
    weight: { type: "density", kgPerM3: MATERIAL_DENSITIES.steel },
    drawing: dressOf(LOAD_DRESSES.kettlebell, name),
  });
  const held = (x: Measure, length: Measure): IStandingBodies.ISite => ({
    at: [x, level, 0],
    surface: { type: "span", length, radius: slim },
    holds: { turnX: { type: "open" } },
  });
  const half = (name: "left" | "right", side: 1 | -1) => {
    const x: Measure = MEASURE.times(side, beside);
    return {
      solids: {
        [`${name}Horn`]: piece(`horn-${name}`, {
          shape: roundRod(MEASURE.less(level, radius), slim),
          at: [x, level, 0],
          turn: PART_FRAMES.Y_TO_NEG_Y,
        }),
        // The corner between the handle and the horn is drawn round.
        [`${name}Corner`]: {
          shape: { type: "sphere", radius: slim },
          at: [x, level, 0],
          material,
          color: colors.handle,
          weight: { type: "drawing" },
        } satisfies IStandingBodies.IWeighed,
      },
      sites: {
        [`${name}Grip`]: held(MEASURE.times(MEASURE.times(0.25, side), window), MEASURE.times(0.5, window)),
        [`${name}HornGrip`]: {
          at: [x, MEASURE.plus(root, MEASURE.times(0.5, bare)), 0],
          // Out to its own side, `+X` down along the horn.
          turn: side > 0 ? PART_FRAMES.Y_TO_POS_X_ROLL : HORN_RIGHT,
          surface: { type: "span", length: bare, radius: slim },
          holds: { turnX: { type: "open" } },
        } satisfies IStandingBodies.ISite,
      },
    };
  };
  const [left, right] = [half("left", 1), half("right", -1)];
  return declareStandingBodies({
    base: "bell",
    bodies: {
      bell: {
        solids: {
          body: {
            shape: { type: "sphere", radius },
            at: [0, radius, 0],
            material,
            color: colors.body,
            weight: { type: "allocated" },
            drawing: dressOf(LOAD_DRESSES.kettlebell, "body"),
          },
          ...(!flat
            ? {}
            : {
                foot: piece("foot", {
                  shape: roundRod(MEASURE.less(radius, footDrop), footRadius),
                }),
              }),
          handle: piece("handle", {
            shape: roundRod(MEASURE.times(2, beside), slim),
            at: [MEASURE.times(-1, beside), level, 0],
            turn: PART_FRAMES.Y_TO_POS_X_ROLL,
          }),
          ...left.solids,
          ...right.solids,
        },
        sites: { grip: held(0, window), ...left.sites, ...right.sites },
      },
    },
    totalKg: massKg,
    rig: {
      symmetries: [
        declareMirrorSymmetry([
          ["leftGrip", "rightGrip"],
          ["leftHornGrip", "rightHornGrip"],
        ]),
      ],
    },
  });
}

/** `+Y` toward `-X` and `+X` down. */
const HORN_RIGHT: IStandingBodies.Turn = [Math.SQRT1_2, -Math.SQRT1_2, 0, 0];
