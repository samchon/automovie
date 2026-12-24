import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBars } from "../vehicle-structures/declareBars";
import { EQUINE_HARNESS_SIDES } from "./EQUINE_HARNESS_SIDES";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackWearer } from "./IEquineTackWearer";
import { measureEquineTack } from "./measureEquineTack";
import { placeEquineAxis } from "./placeEquineAxis";
import { placeEquineBack } from "./placeEquineBack";
import { placeEquineBeside } from "./placeEquineBeside";
import { placeEquineRump } from "./placeEquineRump";

/**
 * The cargo pack saddle: a pad draped down each flank, the cinch under the
 * barrel, the breast collar, the breeching an inch behind the buttocks on its
 * hip straps, and the croup piece along the spine.
 *
 * Each pad carries its side of the rigging.
 */
export function declareEquinePackSaddle(
  d: IEquineTackWearer,
  pack: AutoMovieArchetypeEquine.IPack,
): IEquineTackForm {
  const { strap: radius, segments, along, across: span, thickness, padMass, croupClearance } = pack;
  const color: string = d.colors.pack;
  const last: number = segments - 1;
  const run: number = span / 2;
  const chest: number = segments + 2;
  const croup: IAutoMovieModelAnchor = {
    part: "tail",
    align: { y: "min" },
    axes: "model",
    offset: { y: croupClearance },
  };
  // The pads carry the rigged weight, so the straps add none.
  const strap = { color, radius, share: 0 } as const;
  // The plane across the barrel at the saddle's middle.
  const across: IAutoMovieModelAnchor = {
    ...placeEquineAxis(d.saddleBehind),
    facing: { out: { x: 0, y: 0, z: 1 } },
  };
  return {
    ...measureEquineTack("pack", {
      along,
      across: span,
      thickness,
      croupClearance,
      padMass: [padMass, { unit: "kg" }],
    }),
    parts: [
      ...EQUINE_HARNESS_SIDES.map(
        ([side, sign]): IAutoMovieModelElement => ({
          id: `pad-${side}`,
          color,
          mass: padMass,
          shape: {
            type: "drape",
            round: "trunk",
            plane: across,
            out: { x: 0, y: 1, z: 0 },
            toward: { x: sign, y: 0, z: 0 },
            length: run,
            width: along,
            thickness,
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
          from: { part: { path: ["pad-left"], feature: last }, align: { x: "max", y: "min" } },
          to: { part: { path: ["pad-right"], feature: last }, align: { x: "max", y: "min" } },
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
          gap: d.fit.pack.breeching,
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
                part: { path: ["breast"], feature: sign > 0 ? 0 : chest - 1 },
                align: end,
              },
              to: {
                part: { path: [`pad-${side}`], feature: last },
                align: { x: "max", y: "max" },
              },
            },
            {
              id: `hip-${side}`,
              ...strap,
              from: croup,
              to: {
                part: { path: ["breeching"], feature: sign > 0 ? 0 : last },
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
            // The middle of the pad's outer face, `+X` forward along the back.
            at: {
              // An even count has an edge in the middle, an odd one a facet.
              part: { path: [`pad-${side}`], feature: Math.floor(segments / 2) },
              align: { x: segments % 2 === 0 ? "min" : "center", y: "max" },
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: 0, y: 0, z: sign },
              },
            },
            width: along,
            depth: run,
          }) as const,
      ),
      {
        id: "tie",
        symmetry: "round",
        at: placeEquineBack(d.saddleBehind, {
          y: radius,
          z: -along / 2,
        }),
      },
    ],
    carried: { hindquarters: ["breeching", "hip-left", "hip-right"] },
  };
}
