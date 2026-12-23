import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import type { CreateDoorMeasuresHardware } from "./CreateDoorMeasuresHardware";
import type { DoorDrawDimension } from "./DoorDrawDimension";

type Terms = IAutoMovieModelConstraint<DoorDrawDimension>["terms"];

/** What a deadbolt shows on the leaf, by half its size about the lock's axis. */
const BODIES: readonly { name: string; half: Terms; less: Terms }[] = [
  {
    name: "cylinder",
    half: { deadboltCylinderDiameter: 0.5 },
    less: { deadboltCylinderDiameter: -0.5 },
  },
  {
    name: "thumbturn, at any turn,",
    half: { deadboltThumbturnLength: 0.5 },
    less: { deadboltThumbturnLength: -0.5 },
  },
];

/** What a deadbolt clears below it, above the hardware's own height. */
const below = ({
  bar,
  plate,
  pull,
}: AutoMovieArchetypeDoor.IBuild): Readonly<
  Record<CreateDoorMeasuresHardware, { terms: Terms; minimum: number }>
> => ({
  lever: { terms: {}, minimum: bar },
  knob: { terms: { grip: -0.5 }, minimum: 0 },
  plate: { terms: {}, minimum: plate.y + plate.height / 2 - pull.y },
});

/**
 * The fit of a deadbolt on its leaf: clear of the hardware below it, under the
 * top edge and inside the latch edge, beyond which the jamb stands.
 *
 * @todo The compiler cannot refuse sizes at which declared parts meet. A
 *   relation that keeps the deadbolt clear of the hardware and inside the leaf
 *   replaces these sums and this file.
 */
export function constrainDoorDeadbolt(
  hardware: CreateDoorMeasuresHardware,
  build: AutoMovieArchetypeDoor.IBuild,
): readonly IAutoMovieModelConstraint<DoorDrawDimension>[] {
  const plate = hardware === "plate";
  const under = below(build)[hardware];
  return BODIES.flatMap(
    ({
      name,
      half,
      less,
    }): readonly IAutoMovieModelConstraint<DoorDrawDimension>[] => [
      {
        terms: { deadboltRise: 1, ...less, ...under.terms },
        minimum: under.minimum,
        reason: `The deadbolt's ${name} clears the ${hardware} below it.`,
      },
      {
        terms: {
          deadboltRise: 1,
          height: -1,
          ...half,
          ...(plate ? {} : { hardwareHeight: 1 }),
        },
        maximum: plate ? -build.pull.y : 0,
        reason: `The deadbolt's ${name} stays below the leaf's top edge.`,
      },
      {
        terms: { backset: 1, ...less },
        minimum: 0,
        reason: `The deadbolt's ${name} stays inside the leaf's latch edge.`,
      },
    ],
  );
}
