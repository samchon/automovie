import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import { MEASURE } from "../authored-measures/MEASURE";
import { larger } from "../authored-measures/larger";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBars } from "../vehicle-structures/declareBars";
import { HARNESS_SIDES } from "./HARNESS_SIDES";
import type { ITackForm } from "./ITackForm";
import type { ITackWearer } from "./ITackWearer";
import { measureTack } from "./measureTack";
import { placeTackAxis } from "./placeTackAxis";
import { placeTackBack } from "./placeTackBack";
import { placeTackBeside } from "./placeTackBeside";
import { placeTackRump } from "./placeTackRump";

/**
 * The cargo pack saddle: a pad draped down each flank, the cinch under the
 * barrel, the breast collar, the breeching an inch behind the buttocks on its
 * hip straps, and the croup piece along the spine.
 *
 * Each pad carries its side of the rigging.
 */
export function declarePackSaddle(
  d: ITackWearer,
  pack: AutoMovieArchetypeEquid.IPack,
): ITackForm {
  const { strap: radius, segments, along, across: span, thickness, padMass, croupClearance } = pack;
  const color: string = d.colors.pack;
  const last = MEASURE.less(segments, 1);
  const run = MEASURE.times(0.5, span);
  const chest = MEASURE.plus(segments, 2);
  const halfway = MEASURE.times(0.5, segments);
  const middle = { function: "floor", of: halfway } as const;
  const croup: ITackForm.Bound<IAutoMovieModelAnchor> = {
    part: "tail",
    align: { y: "min" },
    axes: "model",
    offset: { y: croupClearance },
  };
  // The pads carry the rigged weight, so the straps add none.
  const strap = { color, radius, share: 0 } as const;
  // The plane across the barrel at the saddle's middle.
  const across: ITackForm.Bound<IAutoMovieModelAnchor> = {
    ...placeTackAxis(d.saddleBehind),
    facing: { out: { x: 0, y: 0, z: 1 } },
  };
  return {
    ...measureTack("pack", {
      along,
      across: span,
      thickness,
      croupClearance,
      padMass: [padMass, { unit: "kg" }],
    }),
    parts: [
      ...HARNESS_SIDES.map(
        ([side, sign]): ITackForm.Bound<IAutoMovieModelElement> => ({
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
          plane: { ...placeTackRump(), ...UPRIGHT },
          toward: { x: 0, y: 0, z: -1 },
          from: placeTackBeside(placeTackRump(), 1),
          to: placeTackBeside(placeTackRump(), -1),
          radius,
          gap: d.fit.pack.breeching,
          segments,
        },
      },
      ...declareBars<string>(
        HARNESS_SIDES.flatMap(([side, sign]): ITackForm.Bound<IBarRow>[] => {
          const end = { y: sign > 0 ? "min" : "max" } as const;
          return [
            {
              id: `breast-${side}`,
              ...strap,
              from: {
                part: { path: ["breast"], feature: sign > 0 ? 0 : MEASURE.less(chest, 1) },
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
    fits: [
      {
        parts: [
          "pad-left",
          "pad-right",
          "cinch",
          "breast",
          "breast-left",
          "breast-right",
        ],
        depth: larger(radius, thickness),
      },
      { parts: ["breeching", "hip-left", "hip-right"], depth: radius },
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
      ...HARNESS_SIDES.map(
        ([side, sign]) =>
          ({
            id: `${side}Load`,
            // The middle of the pad's outer face, `+X` forward along the back.
            at: {
              // An even count has an edge in the middle, an odd one a facet.
              part: { path: [`pad-${side}`], feature: middle },
              align: { x: { share: MEASURE.less(halfway, middle) }, y: "max" },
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
        at: placeTackBack({
          y: radius,
          z: MEASURE.times(-0.5, along),
        }),
      },
    ],
    carried: { hindquarters: ["breeching", "hip-left", "hip-right"] },
  };
}
