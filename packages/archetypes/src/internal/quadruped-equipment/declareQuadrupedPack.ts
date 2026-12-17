import type { IAutoMovieModelElement } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import type { IQuadrupedFragment } from "../quadruped-anatomy/IQuadrupedFragment";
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
 * crossbars clear the back, and a hump they would meet.
 */
export function declareQuadrupedPack(
  { body, withers, girth, hump }: IDeclareQuadrupedEquipmentProps,
  pack: Readonly<AutoMovieArchetypeQuadrupedEquipment.IPack>,
): IQuadrupedFragment<AutoMovieArchetypeQuadrupedEquipment.Affordance> {
  const { length, width, thickness, railRadius, clearance, hook } = pack;
  const look = { radius: railRadius, color: QUADRUPED_EQUIPMENT_WOOD };
  const middle: number = body.back * withers - body.section.along * girth;
  const x: number = body.section.across * girth + clearance + thickness / 2;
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
      x: sign * (thickness / 2 + hook.radius),
    });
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
      ...ends.map(
        ({ end }): IAutoMovieModelElement => ({
          id: `pack-bridge-${end}`,
          color: QUADRUPED_EQUIPMENT_WOOD,
          shape: { type: "cylinder", radius: railRadius, height: 2 * x },
        }),
      ),
    ],
    connections: [
      ...sides.flatMap(({ connections }) => connections),
      ...ends.map(({ end }) => ({
        parent: {
          part: null,
          offset: { y: middle, z: (end * length) / 2 },
          turn: { z: -90 },
        },
        child: { part: `pack-bridge-${end}` },
        clear: {
          parts: ["trunk", ...(hump === undefined ? [] : [hump])],
          toward: { x: 0, y: 1, z: 0 },
          gap: clearance,
        },
      })),
    ],
    sites: sides.flatMap(({ sites }) => sites),
  };
}
