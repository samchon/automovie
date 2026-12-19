import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { HALF } from "../model-laws/HALF";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { EQUINE_HARNESS_SIDES } from "./EQUINE_HARNESS_SIDES";
import { EQUINE_SURCINGLE_AHEAD } from "./EQUINE_SURCINGLE_AHEAD";
import { EQUINE_SURCINGLE_HANDLE } from "./EQUINE_SURCINGLE_HANDLE";
import { EQUINE_SURCINGLE_PAD } from "./EQUINE_SURCINGLE_PAD";
import { EQUINE_SURCINGLE_SEAT } from "./EQUINE_SURCINGLE_SEAT";
import { EQUINE_SURCINGLE_SPREAD } from "./EQUINE_SURCINGLE_SPREAD";
import { EQUINE_SURCINGLE_STRAP } from "./EQUINE_SURCINGLE_STRAP";
import type { IEquineTackForm } from "./IEquineTackForm";
import { placeEquineBack } from "./placeEquineBack";
import { placeEquineFlank } from "./placeEquineFlank";

/**
 * The vaulting surcingle with a strap down each flank and two handles on top,
 * and the back pad behind it, which a vaulter kneels, stands and sits astride
 * on.
 */
export function declareEquineSurcingle(): IEquineTackForm {
  const { thick, length, width } = EQUINE_SURCINGLE_PAD;
  const { rise, length: grip } = EQUINE_SURCINGLE_HANDLE;
  const { radius, segments } = EQUINE_SURCINGLE_STRAP;
  const quiet = { color: "#2f3a4a", share: 0 } as const;
  const z: number = EQUINE_SURCINGLE_AHEAD;
  const foreGrip: number = AutoMovieCoreModelCompiler.derive(HALF, { a: grip });
  const aftGrip: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: -0.5, powers: { grip: 1 } }] },
    { grip },
  );
  const onTop = (x: number, y: number, ahead: number) =>
    ({
      part: "surcingle",
      align: { y: "max" },
      offset: { x, y, z: ahead },
    }) as const;
  return {
    parts: [
      {
        id: "surcingle",
        ...quiet,
        shape: { type: "box", width: 0.3, height: 0.03, depth: 0.1 },
      },
      ...EQUINE_HARNESS_SIDES.map(
        ([side, sign]) =>
          ({
            id: `surcingle-${side}`,
            ...quiet,
            shape: {
              type: "strap",
              round: "trunk",
              plane: {
                part: "surcingle",
                facing: { out: { x: 0, y: 0, z: 1 } },
              },
              toward: { x: sign, y: 0, z: 0 },
              // Straight under the top's edge.
              from: {
                part: "trunk",
                cast: {
                  from: {
                    part: "surcingle",
                    align: { x: sign > 0 ? "max" : "min", y: "min" },
                  },
                  toward: { x: 0, y: -1, z: 0 },
                },
              },
              to: placeEquineFlank(sign, { z }),
              radius,
              segments,
            },
          }) as const,
      ),
      ...declareBars(
        EQUINE_HARNESS_SIDES.flatMap(([side, sign]): IBarRow[] => {
          const x: number = AutoMovieCoreModelCompiler.derive(
            { terms: [{ factor: 0.5, powers: { sign: 1, spread: 1 } }] },
            { sign, spread: EQUINE_SURCINGLE_SPREAD },
          );
          const aft = onTop(x, rise, aftGrip);
          const fore = onTop(x, rise, foreGrip);
          return [
            {
              id: `handle-${side}`,
              ...quiet,
              radius: 0.015,
              from: aft,
              to: fore,
            },
            {
              id: `handle-${side}-fore`,
              ...quiet,
              radius: 0.012,
              from: onTop(x, 0, foreGrip),
              to: fore,
            },
            {
              id: `handle-${side}-aft`,
              ...quiet,
              radius: 0.012,
              from: onTop(x, 0, aftGrip),
              to: aft,
            },
          ];
        }),
      ),
      {
        id: "pad",
        color: "#d8d2c4",
        share: 0,
        shape: { type: "box", width, height: thick, depth: length },
      },
    ],
    connections: [
      {
        parent: placeEquineBack({ z }),
        child: { part: "surcingle", align: { y: "min" } },
      },
      {
        parent: { part: "surcingle", align: { y: "min", z: "min" } },
        child: { part: "pad", align: { y: "min", z: "max" } },
      },
    ],
    sites: [
      ...EQUINE_HARNESS_SIDES.map(
        ([side]) =>
          ({
            id: `${side}Handle`,
            kind: "handle",
            symmetry: "none",
            at: {
              part: `handle-${side}`,
              axes: "model",
              facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
            },
            grip: "power",
            aperture: 0.03,
            length: grip,
          }) as const,
      ),
      {
        id: "pad",
        kind: "surface",
        at: { part: "pad", align: { y: "max" } },
        width,
        depth: length,
      },
      {
        id: "seat",
        kind: "seat",
        at: {
          part: "pad",
          align: { y: "max", z: "max" },
          offset: { z: -0.03 },
        },
        depth: EQUINE_SURCINGLE_SEAT,
        width,
        astride: true,
        mount: "left",
      },
    ],
  };
}
