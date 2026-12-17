import type { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import type { IQuadrupedFragment } from "../quadruped-anatomy/IQuadrupedFragment";
import { declareBars } from "../vehicle-structures/declareBars";
import { QUADRUPED_EQUIPMENT_WOOD } from "./QUADRUPED_EQUIPMENT_WOOD";
import { declareQuadrupedHook } from "./declareQuadrupedHook";

/**
 * A crossbeam over the neck with its hitch hook ahead, borne by a rail along
 * the crest.
 *
 * The rail lies on the neck. The beam and the hook keep the authored clearance
 * from the neck and from the trunk.
 */
export function declareQuadrupedYoke(
  yoke: Readonly<AutoMovieArchetypeQuadrupedEquipment.IYoke>,
): IQuadrupedFragment<AutoMovieArchetypeQuadrupedEquipment.Affordance> {
  const { radius, neckAt, hook } = yoke;
  const color = QUADRUPED_EQUIPMENT_WOOD;
  const crestAt = (y: number) =>
    ({
      part: "neck",
      align: { y: "min", z: "min" },
      offset: { y, z: -radius },
    }) as const;
  const hitch = declareQuadrupedHook("yoke-hitch", "hitch", hook, "yoke-beam", {
    z: radius + hook.opening / 2 + 2 * hook.radius,
  });
  const parts: IQuadrupedFragment["parts"] = [
    {
      id: "yoke-beam",
      color,
      shape: { type: "cylinder", radius, height: yoke.width },
    },
    ...declareBars([
      {
        id: "yoke-bearing",
        radius,
        color,
        from: crestAt(neckAt - radius),
        to: crestAt(neckAt + radius),
      },
      {
        id: "yoke-bearing-link",
        radius,
        color,
        from: { part: "yoke-bearing" },
        to: { part: "yoke-beam" },
      },
    ]),
    ...hitch.parts,
  ];
  return {
    parts,
    connections: [
      {
        parent: {
          part: "neck",
          align: { y: "min" },
          offset: { y: neckAt },
          turn: { z: -90 },
        },
        child: { part: "yoke-beam" },
        clear: {
          parts: ["neck", "trunk"],
          toward: { x: 0, y: 1, z: 0 },
          gap: yoke.clearance,
          with: hitch.parts.map(({ id }) => id),
        },
      },
    ],
    sites: hitch.sites,
    carried: { neck: parts.map(({ id }) => id) },
  };
}
