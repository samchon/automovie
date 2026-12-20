import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { IAutoMovieModelRoundSection } from "@automovie/interface";

import type { AutoMovieArchetypeCyclingHelmet } from "../../models/props/equipment/AutoMovieArchetypeCyclingHelmet";
import { CYCLING_HELMET_COLOR } from "./CYCLING_HELMET_COLOR";
import { CYCLING_HELMET_LOWER_RISE } from "./CYCLING_HELMET_LOWER_RISE";
import { CYCLING_HELMET_LOWER_SCALE } from "./CYCLING_HELMET_LOWER_SCALE";
import { CYCLING_HELMET_SECTORS } from "./CYCLING_HELMET_SECTORS";
import { CYCLING_HELMET_TOP_SCALE } from "./CYCLING_HELMET_TOP_SCALE";
import { CYCLING_HELMET_UPPER_RISE } from "./CYCLING_HELMET_UPPER_RISE";
import { CYCLING_HELMET_UPPER_SCALE } from "./CYCLING_HELMET_UPPER_SCALE";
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
  params: AutoMovieArchetypeCyclingHelmet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCyclingHelmet.Affordance,
  AutoMovieArchetypeCyclingHelmet.Dimension
> {
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const mass = { dimension: "mass" } as const;
  const thickness = { dimension: "thickness" } as const;
  const holdShare = { dimension: "holdShare" } as const;
  const seat = { operator: "-", left: height, right: thickness } as const;
  const seam = {
    operator: "+", left: CYCLING_HELMET_TOP_SCALE,
    right: {
      operator: "*", left: (CYCLING_HELMET_UPPER_SCALE - CYCLING_HELMET_TOP_SCALE) / (1 - CYCLING_HELMET_UPPER_RISE),
      right: { operator: "/", left: thickness, right: height },
    },
  } as const;
  const side = {
    operator: "+", left: CYCLING_HELMET_UPPER_SCALE,
    right: {
      operator: "*", left: (CYCLING_HELMET_LOWER_SCALE - CYCLING_HELMET_UPPER_SCALE) / (CYCLING_HELMET_UPPER_RISE - CYCLING_HELMET_LOWER_RISE),
      right: { operator: "-", left: CYCLING_HELMET_UPPER_RISE, right: holdShare },
    },
  } as const;
  type Dimension = AutoMovieArchetypeCyclingHelmet.Dimension;
  type Amount = IAutoMovieModelDeclaration.INode<number, Dimension>;
  const rise = (share: Amount) => ({ operator: "*", left: share, right: height } as const);
  const wall = [
    { y: 0, scale: 1 },
    { y: rise(CYCLING_HELMET_LOWER_RISE), scale: CYCLING_HELMET_LOWER_SCALE },
    { y: rise(CYCLING_HELMET_UPPER_RISE), scale: CYCLING_HELMET_UPPER_SCALE },
    { y: seat, scale: seam },
  ] as const;
  const ring = (
    y: Amount, scale: Amount, inner = false,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelRoundSection, Dimension> => {
    const outer = { operator: "*", left: 0.5, right: scale } as const;
    const share = inner ? {
      operator: "-", left: outer, right: { operator: "/", left: thickness, right: width },
    } as const : outer;
    return {
      y,
      radius: {
        x: { operator: "*", left: share, right: width },
        z: { operator: "*", left: share, right: depth },
      },
      segments: CYCLING_HELMET_SECTORS,
    };
  };
  const lean = (factor: number, dimension: Amount) =>
    ({ operator: "*", left: factor, right: dimension } as const);
  return {
    type: "model", id: params.id ?? "wearable", location: params.location,
    name: "helmet",
    draw: drawWearable("helmet", params, seed),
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
            ring(y, scale, true),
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
                x: lean(sign / 2, { operator: "*", left: side, right: width }),
                y: rise(holdShare),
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
            aperture: thickness,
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
  };
}
