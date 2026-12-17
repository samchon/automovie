import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { IBarRow } from "../vehicle-structures/IBarRow";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBars } from "../vehicle-structures/declareBars";
import { EQUINE_HARNESS_ESTIMATES } from "./EQUINE_HARNESS_ESTIMATES";
import { EQUINE_HARNESS_SIDES } from "./EQUINE_HARNESS_SIDES";
import { EQUINE_PACK_BREECHING } from "./EQUINE_PACK_BREECHING";
import { EQUINE_PACK_CANVAS } from "./EQUINE_PACK_CANVAS";
import { EQUINE_PACK_PAD } from "./EQUINE_PACK_PAD";
import type { IEquinePackSaddleResult } from "./IEquinePackSaddleResult";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";
import { placeEquineRump } from "./placeEquineRump";

/**
 * The cargo pack saddle: a pad draped down each flank, the cinch under the
 * barrel, the breast collar, the breeching an inch behind the buttocks on its
 * hip straps, and the croup piece along the spine.
 *
 * The rigging's straps share its mass by their bars.
 */
export function declareEquinePackSaddle(
  { d, back, side: flank, saddle }: IEquineTackProps,
  size: Readonly<IEquinePackSaddleResult>,
): IEquineTackForm {
  const { strap: radius, arc: segments } = EQUINE_HARNESS_ESTIMATES;
  const color = EQUINE_PACK_CANVAS;
  const last: number = segments - 1;
  const run: number = size.across / 2;
  const chest: number = segments + 2;
  // The cinch, the breast collar with its two ties, the breeching with its two
  // hip straps, and the croup piece.
  const bars: number = segments + (chest + 2) + (segments + 2) + 1;
  const bar: number = (size.rigged - size.mass) / bars;
  const croup: IAutoMovieModelAnchor = {
    part: "tail",
    align: { y: "min" },
    axes: "model",
    offset: { y: d.croupClearance },
  };
  const strap = { color, radius } as const;
  return {
    parts: [
      ...EQUINE_HARNESS_SIDES.map(
        ([side, sign]): IAutoMovieModelElement => ({
          id: `pad-${side}`,
          color,
          mass: size.mass / 2,
          shape: {
            type: "drape",
            round: "trunk",
            plane: {
              part: null,
              offset: { z: saddle },
              facing: { out: { x: 0, y: 0, z: 1 } },
            },
            out: { x: 0, y: 1, z: 0 },
            toward: { x: sign, y: 0, z: 0 },
            length: run,
            width: size.along,
            thickness: EQUINE_PACK_PAD,
            segments,
          },
        }),
      ),
      {
        id: "cinch",
        color,
        mass: segments * bar,
        shape: {
          type: "strap",
          round: "trunk",
          plane: {
            part: null,
            offset: { z: saddle },
            facing: { out: { x: 0, y: 0, z: 1 } },
          },
          toward: { x: 0, y: -1, z: 0 },
          from: { part: `pad-left-${last}`, align: { x: "max", y: "min" } },
          to: { part: `pad-right-${last}`, align: { x: "max", y: "min" } },
          radius,
          segments,
        },
      },
      {
        // At the point of shoulder's height, from just behind each elbow.
        id: "breast",
        color,
        mass: chest * bar,
        shape: {
          type: "strap",
          round: "trunk",
          plane: {
            part: "leftForeHumerus",
            align: { y: "min" },
            ...UPRIGHT,
          },
          toward: { x: 0, y: 0, z: 1 },
          from: { part: "leftForeRadius", align: { y: "min" } },
          to: { part: "rightForeRadius", align: { y: "min" } },
          radius,
          segments: chest,
        },
      },
      {
        id: "breeching",
        color,
        mass: segments * bar,
        shape: {
          type: "strap",
          round: "hindquarters",
          plane: { ...placeEquineRump(), ...UPRIGHT },
          toward: { x: 0, y: 0, z: -1 },
          from: placeEquineRump({ x: flank }),
          to: placeEquineRump({ x: -flank }),
          radius,
          gap: EQUINE_PACK_BREECHING,
          segments,
        },
      },
      ...declareBars(
        EQUINE_HARNESS_SIDES.flatMap(([side, sign]): IBarRow[] => {
          const end = { y: sign > 0 ? "min" : "max" } as const;
          return [
            {
              id: `breast-${side}`,
              ...strap,
              mass: bar,
              from: {
                part: `breast-${sign > 0 ? 0 : chest - 1}`,
                align: end,
              },
              to: {
                part: `pad-${side}-${last}`,
                align: { x: "max", y: "max" },
              },
            },
            {
              id: `hip-${side}`,
              ...strap,
              mass: bar,
              from: croup,
              to: {
                part: `breeching-${sign > 0 ? 0 : last}`,
                align: end,
              },
            },
          ];
        }),
      ),
    ],
    lines: [
      {
        id: "croup",
        ...strap,
        share: (100 * bar) / d.mass,
        from: { part: null, contact: "tie" },
        to: croup,
      },
    ],
    sites: [
      ...EQUINE_HARNESS_SIDES.map(
        ([side, sign]) =>
          ({
            id: `${side}Load`,
            kind: "surface",
            // The middle of the pad's outer face, `+X` forward along the back.
            at: {
              part: `pad-${side}-${segments / 2}`,
              align: { x: "min", y: "max" },
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: 0, y: 0, z: sign },
              },
            },
            width: size.along,
            depth: run,
          }) as const,
      ),
      {
        id: "tie",
        kind: "rein",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: back + radius, z: saddle - size.along / 2 },
        },
      },
    ],
    carried: { hindquarters: ["breeching", "hip-left", "hip-right"] },
  };
}
