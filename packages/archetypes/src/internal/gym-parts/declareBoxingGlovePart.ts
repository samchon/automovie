import type { IAutoMoviePartAssembly, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeBoxingGlove } from "../../models/gym/AutoMovieArchetypeBoxingGlove";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { turnedForm } from "../detail-forms/turnedForm";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { strutBetween } from "../part-templates/strutBetween";
import { BOXING_GLOVE_BANDS } from "../training-apparatus/BOXING_GLOVE_BANDS";
import { BOXING_GLOVE_FORM } from "../training-apparatus/BOXING_GLOVE_FORM";
import { BOXING_GLOVE_WEIGHTS } from "../training-apparatus/BOXING_GLOVE_WEIGHTS";
import { TRAINING_COLORS } from "../training-apparatus/TRAINING_COLORS";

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
  const weightKey: AutoMovieArchetypeBoxingGlove.Weight =
    input.weight !== undefined && input.weight !== "specimen" ? input.weight : "10oz";
  const width: Measure = input.width ?? 0.13;
  const length: Measure = input.length ?? ("value" in BOXING_GLOVE_BANDS.length ? BOXING_GLOVE_BANDS.length.value : bandMiddle(BOXING_GLOVE_BANDS.length));
  const height: Measure = input.height ?? ("value" in BOXING_GLOVE_BANDS.height ? BOXING_GLOVE_BANDS.height.value : bandMiddle(BOXING_GLOVE_BANDS.height));
  const cuff: Measure = input.cuff ?? ("value" in BOXING_GLOVE_BANDS.cuff ? BOXING_GLOVE_BANDS.cuff.value : bandMiddle(BOXING_GLOVE_BANDS.cuff));
  const massKg: Measure = input.massKg ?? BOXING_GLOVE_WEIGHTS[weightKey].mass;
  const cuffShare: Measure = input.cuffShare ?? BOXING_GLOVE_FORM.cuffShare;
  const swell: Measure = input.swell ?? BOXING_GLOVE_FORM.swell;
  const bevel: Measure = input.bevel ?? BOXING_GLOVE_FORM.bevel;
  const knuckles: Measure = input.knuckles ?? BOXING_GLOVE_FORM.knuckles;
  const thumb: Measure = input.thumb ?? M.times(BOXING_GLOVE_FORM.thumb, height);
  const thumbLength: Measure =
    input.thumbLength ?? M.times(BOXING_GLOVE_FORM.thumbLength, length);
  const colors = { ...TRAINING_COLORS.boxingGlove, ...input.colors };

  const inner: 1 | -1 = input.hand === "right" ? 1 : -1;
  const halfW: Measure = M.times(0.5, width);
  const halfH: Measure = M.times(0.5, height);
  const halfL: Measure = M.times(0.5, length);
  const halfCuff: Measure = M.times(0.5, cuff);
  const full: Measure = M.times(M.less(0.5, swell), length);
  const left: Measure = M.less(1, bevel);
  const thumbR: Measure = M.times(0.5, thumb);
  const straight: Measure = M.less(thumbLength, thumb);
  const halfStraight: Measure = M.times(0.5, straight);

  const section = (z: Measure, size: Measure): Corner[] => {
    const cut: Measure = M.times(size, left);
    return CORNERS.map((corner) => ({
      x: M.times(M.times(corner.x, halfW), corner.cut === "x" ? cut : size),
      y: M.times(M.times(corner.y, halfH), corner.cut === "y" ? cut : size),
      z,
    }));
  };

  const toward = (from: Measure, to: Measure, share: number): Measure =>
    M.plus(from, M.times(share, M.less(to, from)));

  const padded = (
    span: Measure,
    rows: readonly (readonly [at: number, size: Measure, power: number])[],
  ) =>
    Sketch.sweep<string>({
      correspondence: "parameter",
      spine: {
        points: [
          { x: 0, y: 0, z: M.times(-0.5, span) } satisfies {
            x: Measure;
            y: Measure;
            z: Measure;
          },
          { x: 0, y: 0, z: M.times(0.5, span) } satisfies {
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
          right: M.times(halfW, size),
          left: M.times(halfW, size),
          up: M.times(halfH, size),
          down: M.times(halfH, size),
          exponents: {
            upperRight: power,
            upperLeft: power,
            lowerLeft: power,
            lowerRight: power,
          },
        },
      })),
    });

  const fistDrawing: IStandingBodies.ISolid["drawing"] = {
    type: "finish",
    bodies: [
      {
        form: padded(length, [
          [0, cuffShare, 3],
          [0.03, toward(cuffShare, 1, 0.1), 3],
          [0.12, toward(cuffShare, 1, 0.45), 3],
          [0.24, toward(cuffShare, 1, 0.82), 3],
          [0.38, 1, 3.2],
          [0.56, 1, 3.2],
          [0.72, toward(1, knuckles, 0.2), 3],
          [0.86, toward(1, knuckles, 0.6), 2.8],
          [0.95, knuckles, 2.6],
          [0.985, M.times(0.8, knuckles), 2.5],
          [1, M.times(0.5, knuckles), 2.4],
        ]),
      },
    ],
  };

  const cuffDrawing: IStandingBodies.ISolid["drawing"] = {
    type: "finish",
    bodies: [
      {
        form: padded(cuff, [
          [0, M.times(0.94, cuffShare), 3],
          [0.02, cuffShare, 3],
          [0.07, cuffShare, 3],
          [0.09, M.times(0.95, cuffShare), 3],
          [0.3, M.times(0.95, cuffShare), 3],
          [0.31, cuffShare, 3],
          [0.74, cuffShare, 3],
          [0.75, M.times(0.95, cuffShare), 3],
          [0.92, M.times(0.95, cuffShare), 3],
          [0.95, cuffShare, 3],
          [1, cuffShare, 3],
        ]),
      },
    ],
  };

  const thumbX: Measure = M.times(inner, halfW);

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
                section(M.times(-1, halfL), cuffShare),
                section(M.times(-1, full), 1),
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
                section(M.times(-1, halfCuff), cuffShare),
                section(halfCuff, cuffShare),
              ],
            },
            at: [0, halfH, M.times(-1, halfCuff)],
            drawing: cuffDrawing,
          },
          thumb: {
            material: "composite",
            color: colors.leather,
            weight: { type: "allocated" },
            ...strutBetween(
              [thumbX, halfH, M.less(halfL, halfStraight)],
              [thumbX, halfH, M.plus(halfL, halfStraight)],
              thumbR,
              { round: true },
            ),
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
              width: M.times(knuckles, width),
              depth: M.times(knuckles, height),
            },
          },
        },
      },
    },
    totalKg: massKg,
  });
}
