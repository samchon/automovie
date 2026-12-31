import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import { MEASURE } from "../authored-measures/MEASURE";
import { larger } from "../authored-measures/larger";
import { sitting } from "../contact-surfaces/sitting";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { HARNESS_SIDES } from "./HARNESS_SIDES";
import type { ITackForm } from "./ITackForm";
import type { ITackWearer } from "./ITackWearer";
import { measureTack } from "./measureTack";
import { placeTackBack } from "./placeTackBack";
import { placeTackFlank } from "./placeTackFlank";

/**
 * The vaulting surcingle with a strap down each flank and two handles on top,
 * and the back pad behind it, which a vaulter kneels, stands and sits astride
 * on.
 */
export function declareSurcingle(
  d: ITackWearer,
  surcingle: AutoMovieArchetypeEquid.IVault,
): ITackForm {
  const { thick, length, width } = surcingle.pad;
  const { rise, length: grip } = surcingle.handle;
  const { radius, segments, seatSize, ahead: z } = surcingle;
  const own = d.fit.surcingle;
  const quiet = { color: d.colors.surcingle, share: 0 } as const;
  const foreGrip = MEASURE.times(0.5, grip);
  const aftGrip = MEASURE.times(-0.5, grip);
  const onTop = (x: ITackForm.Bound<number>, y: number, ahead: ITackForm.Bound<number>) =>
    ({
      part: "surcingle",
      align: { y: "max" },
      offset: { x, y, z: ahead },
    }) as const;
  return {
    ...measureTack("surcingle", { seatSize }),
    parts: [
      {
        id: "surcingle",
        ...quiet,
        shape: { type: "box", width: own.width, height: own.thickness, depth: own.depth },
      },
      ...HARNESS_SIDES.map(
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
              to: placeTackFlank(d.saddleBehind, sign, { z }),
              radius,
              segments,
            },
          }) as const,
      ),
      ...declareBars<string>(
        HARNESS_SIDES.flatMap(([side, sign]): ITackForm.Bound<IBarRow>[] => {
          const x = MEASURE.times(sign, MEASURE.times(0.5, surcingle.spread));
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
        parent: placeTackBack({ z }),
        child: { part: "surcingle", align: { y: "min" } },
      },
      {
        parent: { part: "surcingle", align: { y: "min", z: "min" } },
        child: { part: "pad", align: { y: "min", z: "max" } },
      },
    ],
    fits: HARNESS_SIDES.flatMap(([side]) => [
      {
        parts: [`handle-${side}`, `handle-${side}-fore`, `handle-${side}-aft`],
        depth: larger(own.grip, own.post),
      },
      { parts: ["surcingle", `surcingle-${side}`], depth: radius },
    ]),
    sites: [
      ...HARNESS_SIDES.map(
        ([side]) =>
          ({
            id: `${side}Grip`,
            symmetry: "none",
            at: {
              part: `handle-${side}`,
              axes: "model",
              facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
            },
            aperture: MEASURE.times(2, own.grip),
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
          offset: { z: MEASURE.times(-1, own.seat) },
        },
        depth: seatSize,
        width,
      }),
    ],
  };
}
