import type { IBarRow } from "../vehicle-structures/IBarRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { EQUINE_HARNESS_SIDES } from "./EQUINE_HARNESS_SIDES";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";
import { placeEquineBack } from "./placeEquineBack";
import { placeEquineFlank } from "./placeEquineFlank";

/**
 * The vaulting surcingle with a strap down each flank and two handles on top,
 * and the back pad behind it, which a vaulter kneels, stands and sits astride
 * on.
 */
export function declareEquineSurcingle(
  d: IEquineTackProps<"surcingle">,
): IEquineTackForm {
  const { thick, length, width } = d.pad;
  const { rise, length: grip } = d.handle;
  const { radius, segments } = d;
  const own = d.fit.surcingle;
  const quiet = { color: "#2f3a4a", share: 0 } as const;
  const z: number = d.ahead;
  const foreGrip: number = grip / 2;
  const aftGrip: number = -grip / 2;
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
        shape: { type: "box", width: own.width, height: own.thickness, depth: own.depth },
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
              to: placeEquineFlank(d.saddleBehind, sign, { z }),
              radius,
              segments,
            },
          }) as const,
      ),
      ...declareBars(
        EQUINE_HARNESS_SIDES.flatMap(([side, sign]): IBarRow[] => {
          const x: number = sign * d.spread / 2;
          const aft = onTop(x, rise, aftGrip);
          const fore = onTop(x, rise, foreGrip);
          return [
            {
              id: `handle-${side}`,
              ...quiet,
              radius: own.grip,
              from: aft,
              to: fore,
            },
            {
              id: `handle-${side}-fore`,
              ...quiet,
              radius: own.post,
              from: onTop(x, 0, foreGrip),
              to: fore,
            },
            {
              id: `handle-${side}-aft`,
              ...quiet,
              radius: own.post,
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
        parent: placeEquineBack(d.saddleBehind, { z }),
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
            aperture: 2 * own.grip,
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
          offset: { z: -own.seat },
        },
        depth: d.seatSize,
        width,
        astride: true,
        mount: "left",
      },
    ],
  };
}
