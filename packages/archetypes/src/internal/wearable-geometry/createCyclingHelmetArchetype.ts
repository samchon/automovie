import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelRoundSection } from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeCyclingHelmet } from "../../models/props/equipment/AutoMovieArchetypeCyclingHelmet";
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
  const seat: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { height: 1 } },
        { factor: -WORN_PROP_DRAW_SHELL },
      ],
    },
    { height },
  );
  // The share of the rim's width the straight slopes between the sections have
  // at the seat, one shell below the top.
  const seam: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: CYCLING_HELMET_TOP_SCALE },
        {
          factor:
            ((CYCLING_HELMET_UPPER_SCALE - CYCLING_HELMET_TOP_SCALE) *
              WORN_PROP_DRAW_SHELL) /
            (1 - CYCLING_HELMET_UPPER_RISE),
          powers: { height: -1 },
        },
      ],
    },
    { height },
  );
  const side: number =
    CYCLING_HELMET_UPPER_SCALE +
    ((CYCLING_HELMET_LOWER_SCALE - CYCLING_HELMET_UPPER_SCALE) *
      (CYCLING_HELMET_UPPER_RISE - CYCLING_HELMET_SIDE_RISE)) /
      (CYCLING_HELMET_UPPER_RISE - CYCLING_HELMET_LOWER_RISE);
  const rise = (share: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: share, powers: { height: 1 } }] },
      { height },
    );
  const wall = [
    { y: 0, scale: 1 },
    {
      y: rise(CYCLING_HELMET_LOWER_RISE),
      scale: CYCLING_HELMET_LOWER_SCALE,
    },
    {
      y: rise(CYCLING_HELMET_UPPER_RISE),
      scale: CYCLING_HELMET_UPPER_SCALE,
    },
    { y: seat, scale: seam },
  ] as const;
  // A section's half span, less the shell's share of the width inside it.
  const radius = (scale: number, span: number, shell: number): number =>
    AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: 0.5, powers: { scale: 1, span: 1 } },
          { factor: -shell, powers: { span: 1, width: -1 } },
        ],
      },
      { scale, span, width },
    );
  const ring = (
    y: number,
    scale: number,
    shell: number = 0,
  ): IAutoMovieModelRoundSection => ({
    y,
    radius: {
      x: radius(scale, width, shell),
      z: radius(scale, depth, shell),
    },
    segments: CYCLING_HELMET_SECTORS,
  });
  // The side wall's outward normal, from its run between the two sections.
  const lean = (
    factor: number,
    dimension: number,
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { dimension: 1 } }] },
      { dimension },
    );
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
          inner: wall.map(({ y, scale }) =>
            ring(y, scale, WORN_PROP_DRAW_SHELL),
          ),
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
                x: lean((sign * side) / 2, width),
                y: rise(CYCLING_HELMET_SIDE_RISE),
              },
              facing: {
                out: {
                  x: lean(
                    sign *
                      (CYCLING_HELMET_UPPER_RISE - CYCLING_HELMET_LOWER_RISE),
                    height,
                  ),
                  y: lean(
                    (CYCLING_HELMET_LOWER_SCALE - CYCLING_HELMET_UPPER_SCALE) /
                      2,
                    width,
                  ),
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
