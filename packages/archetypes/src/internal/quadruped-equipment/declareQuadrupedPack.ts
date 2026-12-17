import type { IAutoMovieModelElement } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import type { IQuadrupedFragment } from "../quadruped-anatomy/IQuadrupedFragment";
import { sizeQuadrupedBody } from "../quadruped-anatomy/sizeQuadrupedBody";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { declareBars } from "../vehicle-structures/declareBars";
import type { IDeclareQuadrupedEquipmentProps } from "./IDeclareQuadrupedEquipmentProps";
import { QUADRUPED_EQUIPMENT_WOOD } from "./QUADRUPED_EQUIPMENT_WOOD";
import { declareQuadrupedHook } from "./declareQuadrupedHook";

/**
 * A side pad under a rail on each flank, two crossbars over the back on posts,
 * and a load hook outside each pad.
 *
 * The pads keep the authored clearance from the flanks. The frame rests on a
 * rail on each flank, at the trunk's nearest place to the pad's rail, and the
 * crossbars pass over the back, and over a hump they would meet.
 */
export function declareQuadrupedPack(
  { body, withers, girth, hump }: IDeclareQuadrupedEquipmentProps,
  pack: Readonly<AutoMovieArchetypeQuadrupedEquipment.IPack>,
): IQuadrupedFragment<AutoMovieArchetypeQuadrupedEquipment.Affordance> {
  const { back, barrel } = sizeQuadrupedBody({ body, withers, girth });
  const { length, width, thickness, railRadius, clearance, hook } = pack;
  const look = { radius: railRadius, color: QUADRUPED_EQUIPMENT_WOOD };
  const middle: number = back - barrel.halfDepth;
  const x: number = barrel.halfWidth + clearance + thickness / 2;
  const rail: number = middle + width / 2 + railRadius;
  const free: number = railRadius + clearance;
  const meets: boolean =
    hump !== undefined &&
    length / 2 - Math.abs(hump.z) < hump.radius + free &&
    Math.abs(hump.z) - length / 2 < hump.radius + free;
  const bridge: number = Math.max(
    back + free,
    meets ? hump!.y + hump!.radius + free : 0,
  );
  const ends = [
    { end: -1, align: { y: "min" } },
    { end: 1, align: { y: "max" } },
  ] as const;
  const sides = (
    [
      { side: "left", sign: 1, id: "leftLoad" },
      { side: "right", sign: -1, id: "rightLoad" },
    ] as const
  ).map(({ side, sign, id }) => {
    const railOf = (z: number) => ({
      part: null,
      offset: { x: sign * x, y: rail, z },
    });
    const hung = declareQuadrupedHook(
      `pack-${side}-hook`,
      id,
      hook,
      { part: `pack-${side}-rail` },
      { x: sign * (x + thickness / 2 + hook.radius), y: rail, z: 0 },
    );
    return {
      parts: [
        {
          id: `pack-${side}-pad`,
          color: QUADRUPED_EQUIPMENT_WOOD,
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
            id: `pack-${side}-rail`,
            from: railOf(-length / 2),
            to: railOf(length / 2),
          },
          {
            ...look,
            id: `pack-${side}-bearing`,
            from: {
              part: "trunk",
              nearest: railOf(-length / 2),
              reach: { y: railRadius },
            },
            to: {
              part: "trunk",
              nearest: railOf(length / 2),
              reach: { y: railRadius },
            },
          },
          ...ends.flatMap(({ end, align }): IBarRow[] => [
            {
              ...look,
              id: `pack-${side}-bearing-link-${end}`,
              from: { part: `pack-${side}-bearing`, align },
              to: { part: `pack-${side}-rail`, align },
            },
            ...(bridge > rail
              ? [
                  {
                    ...look,
                    id: `pack-${side}-post-${end}`,
                    from: { part: `pack-${side}-rail`, align },
                    to: {
                      part: `pack-bridge-${end}`,
                      align: { y: sign > 0 ? "max" : "min" } as const,
                    },
                  },
                ]
              : []),
          ]),
        ]),
        ...hung.parts,
      ],
      connections: [
        {
          parent: { part: null, offset: { x: sign * x, y: middle } },
          child: { part: `pack-${side}-pad` },
        },
      ],
      sites: hung.sites ?? [],
    };
  });
  return {
    parts: [
      ...sides.flatMap(({ parts }) => parts),
      ...declareBars(
        ends.map(({ end }) => ({
          ...look,
          id: `pack-bridge-${end}`,
          from: {
            part: null,
            offset: { x: -x, y: bridge, z: (end * length) / 2 },
          },
          to: { part: null, offset: { x, y: bridge, z: (end * length) / 2 } },
        })),
      ),
    ],
    connections: sides.flatMap(({ connections }) => connections),
    sites: sides.flatMap(({ sites }) => sites),
  };
}
