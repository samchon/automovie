import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { EQUINE_HARNESS_SIDES } from "./EQUINE_HARNESS_SIDES";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackWearer } from "./IEquineTackWearer";
import { measureEquineTack } from "./measureEquineTack";
import { placeEquineBack } from "./placeEquineBack";
import { placeEquineFlank } from "./placeEquineFlank";
import { sitting } from "../contact-surfaces/sitting";

/**
 * The vaulting surcingle with a strap down each flank and two handles on top,
 * and the back pad behind it, which a vaulter kneels, stands and sits astride
 * on.
 */
export function declareEquineSurcingle(
  d: IEquineTackWearer,
  surcingle: AutoMovieArchetypeEquine.IVault,
): IEquineTackForm {
  const { thick, length, width } = surcingle.pad;
  const { rise, length: grip } = surcingle.handle;
  const { radius, segments, seatSize, ahead: z } = surcingle;
  const own = d.fit.surcingle;
  const quiet = { color: d.colors.surcingle, share: 0 } as const;
  const foreGrip: number = grip / 2;
  const aftGrip: number = -grip / 2;
  const onTop = (x: number, y: number, ahead: number) =>
    ({
      part: "surcingle",
      align: { y: "max" },
      offset: { x, y, z: ahead },
    }) as const;
  return {
    ...measureEquineTack("surcingle", { seatSize }),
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
          const x: number = sign * surcingle.spread / 2;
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
        color: d.colors.vaultingPad,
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
            symmetry: "none",
            at: {
              part: `handle-${side}`,
              axes: "model",
              facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
            },
            aperture: 2 * own.grip,
            length: grip,
          }) as const,
      ),
      {
        id: "pad",
        at: { part: "pad", align: { y: "max" } },
        width,
        depth: length,
      },
      sitting({
        id: "seat",
        at: {
          part: "pad",
          align: { y: "max", z: "max" },
          offset: { z: -own.seat },
        },
        depth: seatSize,
        width,
      }),
    ],
  };
}
