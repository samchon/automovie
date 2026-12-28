import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeKettlebell } from "../../models/gym/AutoMovieArchetypeKettlebell";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { LOAD_COLORS } from "../load-models/LOAD_COLORS";
import { LOAD_DRESSES } from "../load-models/LOAD_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";

type Measure = IStandingBodies.Measure;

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
  const colors = { ...LOAD_COLORS.kettlebell, ...input.colors };
  const radius: Measure = M.times(0.5, diameter);
  const slim: Measure = M.times(0.5, handleDiameter);
  /** Heights of the handle's middle and of its underside. */
  const level: Measure = M.less(height, slim);
  const under: Measure = M.less(height, handleDiameter);
  /** From the middle to the axis of either horn. */
  const beside: Measure = M.times(0.5, M.plus(window, handleDiameter));
  /** How far the ball's surface lies over or under its middle at a distance from its axis. */
  const fall = (away: Measure): Measure =>
    M.root(M.less(M.times(radius, radius), M.times(away, away)));
  /** Where a horn comes out of the ball. */
  const root: Measure = M.plus(radius, fall(beside));
  const bare: Measure = M.less(under, root);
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
    const x: Measure = M.times(side, beside);
    return {
      solids: {
        [`${name}Horn`]: piece(`horn-${name}`, {
          shape: roundRod(M.less(level, radius), slim),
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
        [`${name}Grip`]: held(M.times(0.25 * side, window), M.times(0.5, window)),
        [`${name}HornGrip`]: {
          at: [x, M.plus(root, M.times(0.5, bare)), 0],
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
          ...(foot === false
            ? {}
            : {
                foot: piece("foot", {
                  shape: roundRod(
                    M.less(radius, fall(M.times(0.5, foot))),
                    M.times(0.5, foot),
                  ),
                }),
              }),
          handle: piece("handle", {
            shape: roundRod(M.times(2, beside), slim),
            at: [M.times(-1, beside), level, 0],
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
