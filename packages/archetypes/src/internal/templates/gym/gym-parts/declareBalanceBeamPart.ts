import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../../../primitives/shapes/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeBalanceBeam } from "../../../../templates/gym/AutoMovieArchetypeBalanceBeam";
import { MEASURE } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { BALANCE_BEAM_BANDS } from "../balance-apparatus/BALANCE_BEAM_BANDS";
import { BALANCE_BEAM_REFERENCE } from "../balance-apparatus/BALANCE_BEAM_REFERENCE";
import { BALANCE_COLORS } from "../balance-apparatus/BALANCE_COLORS";
import { BALANCE_DRESSES } from "../balance-apparatus/BALANCE_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { strutBetween } from "../part-templates/strutBetween";
import { dressOf } from "../sport-parts/dressOf";

type Measure = IStandingBodies.Measure;

/**
 * A beam along `Z` over the origin, widest at the middle of its depth, on two floor stands.
 *
 * A pad of the section of the beam closes either end within its length. Each stand is a base
 * across the beam, a post under it and a slanting brace on either side of the post.
 */
export function declareBalanceBeamPart(
  input: AutoMovieArchetypeBalanceBeam.IPartParams = {},
): IAutoMoviePartAssembly {
  const rule = (
    dimension: "length" | "height" | "width" | "sectionWidth" | "sectionDepth",
  ): Measure => bandMiddle(BALANCE_BEAM_BANDS[dimension]!);
  const {
    length = rule("length"),
    height = rule("height"),
    width = rule("width"),
    sectionWidth = rule("sectionWidth"),
    sectionDepth = rule("sectionDepth"),
    padding,
    stands,
    baseWidth,
    baseHeight,
    baseDepth,
    postWidth,
    postDepth,
    brace,
    massKg = 85,
    material = "composite",
  } = { ...BALANCE_BEAM_REFERENCE, ...input };
  const colors = { ...BALANCE_COLORS.balanceBeam, ...input.colors };
  const outer = (
    [[-0.5, 0.5], [0.5, 0.5], [0.5, 0], [0.5, -0.5], [-0.5, -0.5], [-0.5, 0]] as const
  ).map(([x, y]) => ({
    x: MEASURE.times(x, y === 0 ? sectionWidth : width),
    y: MEASURE.times(y, sectionDepth),
  }));
  const beamSweep = (
    span: Measure,
    endScale: number,
  ): IStandingBodies.ISolid["drawing"] => {
    const ring = (scale: number) =>
      outer.map(({ x, y }) => ({
        x: MEASURE.times(scale, x),
        y: MEASURE.times(scale, y),
      }));
    return AutoMovieArchetypeSketch.sweep<string>({
      correspondence: "parameter",
      spine: {
        points: [
          { x: 0, y: 0, z: MEASURE.times(-0.5, span) },
          { x: 0, y: 0, z: MEASURE.times(0.5, span) },
        ],
        normal: { x: 1, y: 0, z: 0 },
      },
      stations: [
        { at: 0, section: { type: "polygon", points: ring(endScale) } },
        { at: 0.04, section: { type: "polygon", points: ring(1) } },
        { at: 0.96, section: { type: "polygon", points: ring(1) } },
        { at: 1, section: { type: "polygon", points: ring(endScale) } },
      ],
    });
  };
  const piece = (
    name: string,
    color: AutoMovieArchetypeBalanceBeam.Colored,
    solid: Pick<IStandingBodies.ISolid, "shape" | "at" | "turn" | "material" | "drawing">,
  ): IStandingBodies.IWeighed => ({
    material,
    drawing: dressOf(BALANCE_DRESSES.balanceBeam, name),
    ...solid,
    color: colors[color],
    weight: { type: "allocated" },
  });
  const middle: Measure = MEASURE.less(height, MEASURE.times(0.5, sectionDepth));
  const tall: Measure = MEASURE.less(MEASURE.less(height, sectionDepth), baseHeight);
  const end = (name: string, side: 1 | -1): Record<string, IStandingBodies.Solid> => {
    const z: Measure = MEASURE.times(MEASURE.times(0.5, side), stands);
    const post: IStandingBodies.Point = [0, MEASURE.plus(baseHeight, MEASURE.times(0.5, tall)), z];
    // From a brace's own thickness inside the end of the base into the middle of the post.
    const toe: Measure = MEASURE.less(MEASURE.times(0.5, baseWidth), brace);
    return {
      [`${name}Pad`]: piece(`pad-${name}`, "pads", {
        shape: { type: "extrusion", outer, depth: padding },
        at: [0, middle, MEASURE.times(MEASURE.times(0.5, side), MEASURE.less(length, padding))],
        material: "foam",
        drawing: beamSweep(padding, 0.9),
      }),
      [`${name}Foot`]: piece(`foot-${name}`, "feet", {
        shape: { type: "box", width: baseWidth, height: baseHeight, depth: baseDepth },
        at: [0, MEASURE.times(0.5, baseHeight), z],
      }),
      [`${name}Post`]: piece(`stand-${name}`, "stands", {
        shape: { type: "box", width: postWidth, height: tall, depth: postDepth },
        at: post,
      }),
      [`${name}LeftBrace`]: piece(`brace-${name}-left`, "stands",
        strutBetween([toe, baseHeight, z], post, MEASURE.times(0.5, brace))),
      [`${name}RightBrace`]: piece(`brace-${name}-right`, "stands",
        strutBetween([MEASURE.times(-1, toe), baseHeight, z], post, MEASURE.times(0.5, brace))),
    };
  };
  return declareStandingBodies({
    base: "beam",
    bodies: {
      beam: {
        solids: {
          beam: piece("beam", "beam", {
            shape: { type: "extrusion", outer, depth: MEASURE.less(length, MEASURE.times(2, padding)) },
            at: [0, middle, 0],
            drawing: beamSweep(MEASURE.less(length, MEASURE.times(2, padding)), 0.96),
          }),
          ...end("front", 1),
          ...end("back", -1),
        },
        sites: {
          top: {
            at: [0, height, 0],
            surface: { type: "rectangle", width, depth: length },
          },
        },
      },
    },
    totalKg: massKg,
  });
}
