import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { HALF } from "../model-laws/HALF";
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
import { placeEquineAxis } from "./placeEquineAxis";
import { placeEquineBack } from "./placeEquineBack";
import { placeEquineBeside } from "./placeEquineBeside";
import { placeEquineRump } from "./placeEquineRump";

/**
 * The cargo pack saddle: a pad draped down each flank, the cinch under the
 * barrel, the breast collar, the breeching an inch behind the buttocks on its
 * hip straps, and the croup piece along the spine.
 *
 * The rigging's straps share its mass by their bars.
 */
export function declareEquinePackSaddle(
  { d }: IEquineTackProps,
  size: Readonly<IEquinePackSaddleResult>,
): IEquineTackForm {
  const { strap: radius, arc: segments } = EQUINE_HARNESS_ESTIMATES;
  const color = EQUINE_PACK_CANVAS;
  const last: number = segments - 1;
  const run: number = AutoMovieCoreModelCompiler.derive(HALF, {
    a: size.across,
  });
  const chest: number = segments + 2;
  const croup: IAutoMovieModelAnchor = {
    part: "tail",
    align: { y: "min" },
    axes: "model",
    offset: { y: d.croupClearance },
  };
  // The pads carry the rigged weight, so the straps add none.
  const strap = { color, radius, share: 0 } as const;
  // The plane across the barrel at the saddle's middle.
  const across: IAutoMovieModelAnchor = {
    ...placeEquineAxis(),
    facing: { out: { x: 0, y: 0, z: 1 } },
  };
  return {
    parts: [
      ...EQUINE_HARNESS_SIDES.map(
        ([side, sign]): IAutoMovieModelElement => ({
          id: `pad-${side}`,
          color,
          mass: AutoMovieCoreModelCompiler.derive(HALF, { a: size.rigged }),
          shape: {
            type: "drape",
            round: "trunk",
            plane: across,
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
        share: 0,
        shape: {
          type: "strap",
          round: "trunk",
          plane: across,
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
        share: 0,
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
        share: 0,
        shape: {
          type: "strap",
          round: "hindquarters",
          plane: { ...placeEquineRump(), ...UPRIGHT },
          toward: { x: 0, y: 0, z: -1 },
          from: placeEquineBeside(placeEquineRump(), 1),
          to: placeEquineBeside(placeEquineRump(), -1),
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
        at: placeEquineBack({
          y: radius,
          z: AutoMovieCoreModelCompiler.derive(
            { terms: [{ factor: -0.5, powers: { along: 1 } }] },
            { along: size.along },
          ),
        }),
      },
    ],
    carried: { hindquarters: ["breeching", "hip-left", "hip-right"] },
  };
}
