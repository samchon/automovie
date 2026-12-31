import type { IAutoMoviePartAssembly, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../../../primitives/shapes/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeBoxingGlove } from "../../../../templates/gym/AutoMovieArchetypeBoxingGlove";
import { MEASURE } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { turnedForm } from "../detail-forms/turnedForm";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { BOXING_GLOVE_BANDS } from "../training-apparatus/BOXING_GLOVE_BANDS";
import { BOXING_GLOVE_FORM } from "../training-apparatus/BOXING_GLOVE_FORM";
import { BOXING_GLOVE_WEIGHTS } from "../training-apparatus/BOXING_GLOVE_WEIGHTS";
import { TRAINING_COLORS } from "../training-apparatus/TRAINING_COLORS";
import { specimenPart } from "./specimenPart";

type Measure = IStandingBodies.Measure;
type Corner = {
  readonly x: Measure;
  readonly y: Measure;
  readonly z: Measure;
};

const CORNERS = [
  { x: 1, y: 1, cut: "y" },
  { x: 1, y: 1, cut: "x" },
  { x: -1, y: 1, cut: "x" },
  { x: -1, y: 1, cut: "y" },
  { x: -1, y: -1, cut: "y" },
  { x: -1, y: -1, cut: "x" },
  { x: 1, y: -1, cut: "x" },
  { x: 1, y: -1, cut: "y" },
] as const;

const THUMB_DRESS = turnedForm([
  [0, 0],
  [0.24, 0, 0.034],
  [0.46, 0, 0.134],
  [0.66, 0, 0.294],
  [0.8, 0, 0.5],
  [0.89, 0, 0.75],
  [0.94, 0, 1.1],
  [1, 0.5],
  [0.94, 1, -1.1],
  [0.89, 1, -0.75],
  [0.8, 1, -0.5],
  [0.66, 1, -0.294],
  [0.46, 1, -0.134],
  [0.24, 1, -0.034],
  [0, 1],
]);

/**
 * A padded boxing glove lying on its palm with the fist toward `+Z`, cuff back along `-Z`,
 * and thumb along the inner side of the fist.
 */
export function declareBoxingGlovePart(
  input: AutoMovieArchetypeBoxingGlove.IPartParams = {},
): IAutoMoviePartAssembly {
  if (input.weight === "specimen")
    return specimenPart<"massKg">(
      "boxingGlove", { massKg: "kg" }, input,
      (size) => build(input, size("massKg")),
    );
  const weightKey = input.weight ?? "10oz";
  return build(input, input.massKg ?? BOXING_GLOVE_WEIGHTS[weightKey].mass);
}

function build(input: AutoMovieArchetypeBoxingGlove.IPartParams, massKg: Measure): IAutoMoviePartAssembly {
  const width: Measure = input.width ?? 0.13;
  const length: Measure = input.length ?? ("value" in BOXING_GLOVE_BANDS.length ? BOXING_GLOVE_BANDS.length.value : bandMiddle(BOXING_GLOVE_BANDS.length));
  const height: Measure = input.height ?? ("value" in BOXING_GLOVE_BANDS.height ? BOXING_GLOVE_BANDS.height.value : bandMiddle(BOXING_GLOVE_BANDS.height));
  const cuff: Measure = input.cuff ?? ("value" in BOXING_GLOVE_BANDS.cuff ? BOXING_GLOVE_BANDS.cuff.value : bandMiddle(BOXING_GLOVE_BANDS.cuff));
  const cuffShare: Measure = input.cuffShare ?? BOXING_GLOVE_FORM.cuffShare;
  const swell: Measure = input.swell ?? BOXING_GLOVE_FORM.swell;
  const bevel: Measure = input.bevel ?? BOXING_GLOVE_FORM.bevel;
  const knuckles: Measure = input.knuckles ?? BOXING_GLOVE_FORM.knuckles;
  const thumb: Measure = input.thumb ?? MEASURE.times(BOXING_GLOVE_FORM.thumb, height);
  const thumbLength: Measure =
    input.thumbLength ?? MEASURE.times(BOXING_GLOVE_FORM.thumbLength, length);
  const colors = { ...TRAINING_COLORS.boxingGlove, ...input.colors };

  const inner: 1 | -1 = input.hand === "right" ? 1 : -1;
  const halfW: Measure = MEASURE.times(0.5, width);
  const halfH: Measure = MEASURE.times(0.5, height);
  const halfL: Measure = MEASURE.times(0.5, length);
  const halfCuff: Measure = MEASURE.times(0.5, cuff);
  const full: Measure = MEASURE.times(MEASURE.less(0.5, swell), length);
  const left: Measure = MEASURE.less(1, bevel);
  const thumbR: Measure = MEASURE.times(0.5, thumb);
  const straight: Measure = MEASURE.less(thumbLength, thumb);
  const halfStraight: Measure = MEASURE.times(0.5, straight);

  const section = (z: Measure, size: Measure): Corner[] => {
    const cut: Measure = MEASURE.times(size, left);
    return CORNERS.map((corner) => ({
      x: MEASURE.times(MEASURE.times(corner.x, halfW), corner.cut === "x" ? cut : size),
      y: MEASURE.times(MEASURE.times(corner.y, halfH), corner.cut === "y" ? cut : size),
      z,
    }));
  };

  const toward = (from: Measure, to: Measure, share: number): Measure =>
    MEASURE.plus(from, MEASURE.times(share, MEASURE.less(to, from)));

  const padded = (
    span: Measure,
    rows: readonly (readonly [at: number, size: Measure, power: number])[],
  ) =>
    AutoMovieArchetypeSketch.sweep<string>({
      correspondence: "parameter",
      spine: {
        points: [
          { x: 0, y: 0, z: MEASURE.times(-0.5, span) } satisfies {
            x: Measure;
            y: Measure;
            z: Measure;
          },
          { x: 0, y: 0, z: MEASURE.times(0.5, span) } satisfies {
            x: Measure;
            y: Measure;
            z: Measure;
          },
        ] as readonly IAutoMovieVector3[],
        normal: { x: 1, y: 0, z: 0 },
      },
      stations: rows.map(([at, size, power]) => ({
        at,
        section: {
          type: "superellipse",
          right: MEASURE.times(halfW, size),
          left: MEASURE.times(halfW, size),
          up: MEASURE.times(halfH, size),
          down: MEASURE.times(halfH, size),
          exponents: {
            upperRight: power,
            upperLeft: power,
            lowerLeft: power,
            lowerRight: power,
          },
        },
      })),
    });

  const fistDrawing: IStandingBodies.ISolid["drawing"] = padded(length, [
    [0, cuffShare, 3],
    [0.03, toward(cuffShare, 1, 0.1), 3],
    [0.12, toward(cuffShare, 1, 0.45), 3],
    [0.24, toward(cuffShare, 1, 0.82), 3],
    [0.38, 1, 3.2],
    [0.56, 1, 3.2],
    [0.72, toward(1, knuckles, 0.2), 3],
    [0.86, toward(1, knuckles, 0.6), 2.8],
    [0.95, knuckles, 2.6],
    [0.985, MEASURE.times(0.8, knuckles), 2.5],
    [1, MEASURE.times(0.5, knuckles), 2.4],
  ]);

  const cuffDrawing: IStandingBodies.ISolid["drawing"] = padded(cuff, [
    [0, MEASURE.times(0.94, cuffShare), 3],
    [0.02, cuffShare, 3],
    [0.07, cuffShare, 3],
    [0.09, MEASURE.times(0.95, cuffShare), 3],
    [0.3, MEASURE.times(0.95, cuffShare), 3],
    [0.31, cuffShare, 3],
    [0.74, cuffShare, 3],
    [0.75, MEASURE.times(0.95, cuffShare), 3],
    [0.92, MEASURE.times(0.95, cuffShare), 3],
    [0.95, cuffShare, 3],
    [1, cuffShare, 3],
  ]);

  const thumbX: Measure = MEASURE.times(inner, halfW);

  return declareStandingBodies({
    base: "glove",
    bodies: {
      glove: {
        solids: {
          fist: {
            material: "composite",
            color: colors.leather,
            weight: { type: "allocated" },
            shape: {
              type: "loft",
              outer: [
                section(MEASURE.times(-1, halfL), cuffShare),
                section(MEASURE.times(-1, full), 1),
                section(full, 1),
                section(halfL, knuckles),
              ],
            },
            at: [0, halfH, halfL],
            drawing: fistDrawing,
          },
          cuff: {
            material: "composite",
            color: colors.leather,
            weight: { type: "allocated" },
            shape: {
              type: "loft",
              outer: [
                section(MEASURE.times(-1, halfCuff), cuffShare),
                section(halfCuff, cuffShare),
              ],
            },
            at: [0, halfH, MEASURE.times(-1, halfCuff)],
            drawing: cuffDrawing,
          },
          thumb: {
            material: "composite",
            color: colors.leather,
            weight: { type: "allocated" },
            shape: {
              type: "strut",
              from: { part: null, offset: { x: thumbX, y: halfH, z: MEASURE.less(halfL, halfStraight) } },
              to: { part: null, offset: { x: thumbX, y: halfH, z: MEASURE.plus(halfL, halfStraight) } },
              radius: thumbR,
              round: true,
            },
            drawing: THUMB_DRESS,
          },
        },
        sites: {
          wear: {
            at: [0, halfH, halfL],
            turn: PART_FRAMES.Y_TO_NEG_Z,
            surface: { type: "point" },
          },
          face: {
            at: [0, halfH, length],
            turn: PART_FRAMES.Y_TO_POS_Z,
            surface: {
              type: "rectangle",
              width: MEASURE.times(knuckles, width),
              depth: MEASURE.times(knuckles, height),
            },
          },
        },
      },
    },
    totalKg: massKg,
  });
}
