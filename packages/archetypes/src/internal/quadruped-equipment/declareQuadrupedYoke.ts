import type { AutoMovieArchetypeQuadrupedEquipment } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IQuadrupedFragment } from "../quadruped-anatomy/IQuadrupedFragment";
import { declareBars } from "../vehicle-structures/declareBars";
import type { IDeclareQuadrupedEquipmentProps } from "./IDeclareQuadrupedEquipmentProps";
import { QUADRUPED_EQUIPMENT_COLORS } from "./QUADRUPED_EQUIPMENT_COLORS";
import { declareQuadrupedHook } from "./declareQuadrupedHook";

/**
 * A crossbeam over the neck with its hitch hook ahead, borne by a rail along
 * the crest.
 *
 * The rail lies on the neck. The beam and the hook keep the authored clearance
 * from the neck and from the trunk.
 */
export function declareQuadrupedYoke(
  { params }: IDeclareQuadrupedEquipmentProps,
  yoke: Readonly<AutoMovieArchetypeQuadrupedEquipment.IYoke>,
): IQuadrupedFragment<AutoMovieArchetypeQuadrupedEquipment.Affordance> {
  const { radius, neckAt, hook } = yoke;
  const colors = { ...QUADRUPED_EQUIPMENT_COLORS, ...params.colors };
  const color: string = colors.frame;
  // A beam's radius to either side of the beam's place along the neck.
  const under = MEASURE.times(-1, radius);
  const crestAt = (end: -1 | 1) =>
    ({
      part: "neck",
      align: { y: "min", z: "min" },
      offset: { y: neckAt, z: under },
      reach: { y: MEASURE.times(end, radius) },
    }) as const;
  const hitch = declareQuadrupedHook("yoke-hitch", "hitch", hook, "yoke-beam", {
    // The hook's rear upright stands a bar's radius ahead of the beam.
    z: MEASURE.plus(radius, MEASURE.times(0.5, hook.opening), MEASURE.times(2, hook.radius)),
  }, colors.hook, radius);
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
        from: crestAt(-1),
        to: crestAt(1),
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
    fits: [
      {
        parts: ["yoke-beam", "yoke-bearing", "yoke-bearing-link"],
        depth: radius,
      },
      ...(hitch.fits ?? []),
    ],
    sites: hitch.sites,
    carried: { neck: parts.map(({ id }) => id) },
  };
}
