import type { IAutoMovieModelConstraint } from "@automovie/interface";

import { CREATE_DOOR_MEASURES_PLATE } from "./CREATE_DOOR_MEASURES_PLATE";
import { CREATE_DOOR_MEASURES_PLATE_HEIGHT } from "./CREATE_DOOR_MEASURES_PLATE_HEIGHT";
import { CREATE_DOOR_MEASURES_PULL_HEIGHT } from "./CREATE_DOOR_MEASURES_PULL_HEIGHT";
import type { CreateDoorMeasuresHardware } from "./CreateDoorMeasuresHardware";
import { DOOR_BAR } from "./DOOR_BAR";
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
const BELOW: Readonly<
  Record<CreateDoorMeasuresHardware, { terms: Terms; minimum: number }>
> = {
  lever: { terms: {}, minimum: DOOR_BAR },
  knob: { terms: { grip: -0.5 }, minimum: 0 },
  plate: {
    terms: {},
    minimum:
      CREATE_DOOR_MEASURES_PLATE_HEIGHT +
      CREATE_DOOR_MEASURES_PLATE.height / 2 -
      CREATE_DOOR_MEASURES_PULL_HEIGHT,
  },
};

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
): readonly IAutoMovieModelConstraint<DoorDrawDimension>[] {
  const plate = hardware === "plate";
  return BODIES.flatMap(
    ({
      name,
      half,
      less,
    }): readonly IAutoMovieModelConstraint<DoorDrawDimension>[] => [
      {
        terms: { deadboltRise: 1, ...less, ...BELOW[hardware].terms },
        minimum: BELOW[hardware].minimum,
        reason: `The deadbolt's ${name} clears the ${hardware} below it.`,
      },
      {
        terms: {
          deadboltRise: 1,
          height: -1,
          ...half,
          ...(plate ? {} : { hardwareHeight: 1 }),
        },
        maximum: plate ? -CREATE_DOOR_MEASURES_PULL_HEIGHT : 0,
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
