import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelRoundSection } from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCyclingHelmet } from "../../props/equipment/AutoMovieArchetypeCyclingHelmet";
import { CYCLING_HELMET_COLOR } from "./CYCLING_HELMET_COLOR";
import { CYCLING_HELMET_LOWER_RISE } from "./CYCLING_HELMET_LOWER_RISE";
import { CYCLING_HELMET_LOWER_SCALE } from "./CYCLING_HELMET_LOWER_SCALE";
import { CYCLING_HELMET_SECTORS } from "./CYCLING_HELMET_SECTORS";
import { CYCLING_HELMET_SIDE_RISE } from "./CYCLING_HELMET_SIDE_RISE";
import { CYCLING_HELMET_TOP_SCALE } from "./CYCLING_HELMET_TOP_SCALE";
import { CYCLING_HELMET_UPPER_RISE } from "./CYCLING_HELMET_UPPER_RISE";
import { CYCLING_HELMET_UPPER_SCALE } from "./CYCLING_HELMET_UPPER_SCALE";
import { WORN_PROP_DRAW_SHELL } from "./WORN_PROP_DRAW_SHELL";
import { drawWearable } from "./drawWearable";

/**
 * A cycling helmet with its open rim at Y zero and its front along `+Z`: an oval
 * shell wall under a solid cap whose flat underside rests on the head.
 *
 * A hand takes each side wall with its palm on the shell's outside and its
 * fingers up over the dome, as the helmet manuals show both hands putting it on
 * (LS2's motorcycle helmet and an AS/NZ bicycle helmet): `hold` on the right
 * side (-X), `brace` on the left.
 */
export function createCyclingHelmetArchetype(
  params: AutoMovieArchetypeCyclingHelmet.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCyclingHelmet.Affordance,
  AutoMovieArchetypeCyclingHelmet.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawWearable("helmet", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { width, height, depth, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeCyclingHelmet.Dimension, number>
  >;
  const seat: number = height - WORN_PROP_DRAW_SHELL;
  // The share of the rim's width the straight slopes between the sections have.
  const seam: number =
    CYCLING_HELMET_TOP_SCALE +
    ((CYCLING_HELMET_UPPER_SCALE - CYCLING_HELMET_TOP_SCALE) *
      (1 - seat / height)) /
      (1 - CYCLING_HELMET_UPPER_RISE);
  const side: number =
    CYCLING_HELMET_UPPER_SCALE +
    ((CYCLING_HELMET_LOWER_SCALE - CYCLING_HELMET_UPPER_SCALE) *
      (CYCLING_HELMET_UPPER_RISE - CYCLING_HELMET_SIDE_RISE)) /
      (CYCLING_HELMET_UPPER_RISE - CYCLING_HELMET_LOWER_RISE);
  const wall = [
    { y: 0, scale: 1 },
    {
      y: CYCLING_HELMET_LOWER_RISE * height,
      scale: CYCLING_HELMET_LOWER_SCALE,
    },
    {
      y: CYCLING_HELMET_UPPER_RISE * height,
      scale: CYCLING_HELMET_UPPER_SCALE,
    },
    { y: seat, scale: seam },
  ] as const;
  const inset: number = (2 * WORN_PROP_DRAW_SHELL) / width;
  const ring = (y: number, scale: number): IAutoMovieModelRoundSection => ({
    y,
    radius: { x: (scale * width) / 2, z: (scale * depth) / 2 },
    segments: CYCLING_HELMET_SECTORS,
  });
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "helmet",
    dimensions: dimensions.value,
    parts: [
      {
        id: "shell",
        shape: {
          type: "loft",
          outer: [ring(seat, seam), ring(height, CYCLING_HELMET_TOP_SCALE)],
        },
        color: CYCLING_HELMET_COLOR,
      },
      {
        id: "shell-wall",
        shape: {
          type: "loft",
          outer: wall.map(({ y, scale }) => ring(y, scale)),
          inner: wall.map(({ y, scale }) => ring(y, scale - inset)),
          closed: true,
        },
        color: CYCLING_HELMET_COLOR,
      },
    ],
    sites: [
      ...(
        [
          { id: "hold", sign: -1 },
          { id: "brace", sign: 1 },
        ] as const
      ).map(
        ({ id, sign }) =>
          ({
            id,
            kind: "handle",
            symmetry: "none",
            at: {
              part: null,
              offset: {
                x: (sign * side * width) / 2,
                y: CYCLING_HELMET_SIDE_RISE * height,
              },
              facing: {
                out: {
                  x:
                    sign *
                    (CYCLING_HELMET_UPPER_RISE - CYCLING_HELMET_LOWER_RISE) *
                    height,
                  y:
                    ((CYCLING_HELMET_LOWER_SCALE - CYCLING_HELMET_UPPER_SCALE) *
                      width) /
                    2,
                  z: 0,
                },
                along: { x: 0, y: 1, z: 0 },
              },
            },
            grip: "power",
            aperture: WORN_PROP_DRAW_SHELL,
          }) as const,
      ),
      {
        id: "wear",
        kind: "socket",
        at: {
          part: null,
          offset: { y: seat },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  });
}
