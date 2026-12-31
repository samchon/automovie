import type { IAutoMovieModelElement } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedEquipment } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IQuadrupedFragment } from "../quadruped-anatomy/IQuadrupedFragment";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBars } from "../vehicle-structures/declareBars";
import type { IDeclareQuadrupedEquipmentProps } from "./IDeclareQuadrupedEquipmentProps";
import { QUADRUPED_EQUIPMENT_COLORS } from "./QUADRUPED_EQUIPMENT_COLORS";
import { declareQuadrupedHook } from "./declareQuadrupedHook";

/**
 * A side pad under a rail on each flank, two crossbars over the back on posts,
 * and a load hook outside each pad.
 *
 * The pads keep the authored clearance from the flanks. The frame rests on a
 * rail on each flank, at the trunk's nearest place to the pad's rail, and the
 * crossbars clear the back, and every hump they would meet.
 */
export function declareQuadrupedPack(
  { params, humps }: IDeclareQuadrupedEquipmentProps,
  pack: Readonly<AutoMovieArchetypeQuadrupedEquipment.IPack>,
): IQuadrupedFragment<AutoMovieArchetypeQuadrupedEquipment.Affordance> {
  const { length, width, thickness, railRadius, clearance, hook } = pack;
  const colors = { ...QUADRUPED_EQUIPMENT_COLORS, ...params.colors };
  const look = { radius: railRadius, color: colors.frame };
  const ends = [
    { end: -1, align: { y: "min" }, edge: { y: "max", z: "min" } },
    { end: 1, align: { y: "max" }, edge: { y: "max", z: "max" } },
  ] as const;
  const sides = (
    [
      { side: "left", sign: 1, id: "leftLoad", to: { y: "max" } },
      { side: "right", sign: -1, id: "rightLoad", to: { y: "min" } },
    ] as const
  ).map(({ side, sign, id, to }) => {
    const rail: string = `pack-${side}-rail`;
    const railOf = (edge: (typeof ends)[number]["edge"]) =>
      ({
        part: `pack-${side}-pad`,
        align: edge,
        offset: { y: railRadius },
      }) as const;
    const bearingOf = (edge: (typeof ends)[number]["edge"]) =>
      ({
        part: "trunk",
        nearest: railOf(edge),
        reach: { y: railRadius },
      }) as const;
    const hung = declareQuadrupedHook(`pack-${side}-hook`, id, hook, rail, {
      // Against the pad's outer face.
      x: MEASURE.times(sign, MEASURE.plus(MEASURE.times(0.5, thickness), hook.radius)),
    }, colors.hook, railRadius);
    return {
      parts: [
        {
          id: `pack-${side}-pad`,
          color: colors.frame,
          shape: {
            type: "box",
            width: thickness,
            height: width,
            depth: length,
          },
        } satisfies IAutoMovieModelElement,
        ...declareBars([
          {
            ...look,
            id: rail,
            from: railOf(ends[0].edge),
            to: railOf(ends[1].edge),
          },
          {
            ...look,
            id: `pack-${side}-bearing`,
            from: bearingOf(ends[0].edge),
            to: bearingOf(ends[1].edge),
          },
          ...ends.flatMap(({ end, align }): IBarRow[] => [
            {
              ...look,
              id: `pack-${side}-bearing-link-${end}`,
              from: { part: `pack-${side}-bearing`, align },
              to: { part: rail, align },
            },
            {
              ...look,
              id: `pack-${side}-post-${end}`,
              from: { part: rail, align },
              to: { part: `pack-bridge-${end}`, align: to },
            },
          ]),
        ]),
        ...hung.parts,
      ],
      connections: [
        {
          // Beside the barrel's widest point, midway along the trunk, the
          // clearance and half the pad's thickness out.
          parent: {
            part: "trunk",
            align: { x: sign > 0 ? "max" : "min", y: "center" } as const,
            ...UPRIGHT,
            offset: { x: MEASURE.times(sign, clearance) },
            reach: { x: MEASURE.times(sign, MEASURE.times(0.5, thickness)) },
          },
          child: { part: `pack-${side}-pad` },
        },
      ],
      fits: [
        {
          parts: [
            rail,
            `pack-${side}-bearing`,
            `pack-${side}-bearing-link--1`,
            `pack-${side}-bearing-link-1`,
            `pack-${side}-post--1`,
            `pack-${side}-post-1`,
            "pack-bridge--1",
            "pack-bridge-1",
          ],
          depth: railRadius,
        },
        ...(hung.fits ?? []),
      ],
      sites: hung.sites ?? [],
    };
  });
  return {
    parts: [
      ...sides.flatMap(({ parts }) => parts),
      ...ends.map(
        ({ end }): IAutoMovieModelElement => ({
          // From one pad's middle to the other's, at the pads' ends, lifted
          // clear of the back and a hump.
          id: `pack-bridge-${end}`,
          color: colors.frame,
          shape: {
            type: "strut",
            radius: railRadius,
            from: {
              part: "pack-right-pad",
              align: { z: end < 0 ? "min" : "max" },
            },
            to: {
              part: "pack-left-pad",
              align: { z: end < 0 ? "min" : "max" },
            },
            clear: {
              parts: ["trunk", ...(humps ?? [])],
              toward: { x: 0, y: 1, z: 0 },
              gap: clearance,
            },
          },
        }),
      ),
    ],
    connections: sides.flatMap(({ connections }) => connections),
    fits: sides.flatMap(({ fits }) => fits),
    sites: sides.flatMap(({ sites }) => sites),
  };
}
