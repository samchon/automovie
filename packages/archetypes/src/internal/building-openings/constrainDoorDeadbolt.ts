import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import type { CreateDoorMeasuresHardware } from "./CreateDoorMeasuresHardware";
import type { DoorDrawDimension } from "./DoorDrawDimension";

/**
 * The room a deadbolt's thumbturn sweeps: clear of the hardware below it, under
 * the top edge and inside the latch edge, beyond which the jamb stands.
 *
 * @todo A relation is read at a joint's ends, and a thumbturn that turns past
 *   upright reaches farthest between them. Once the engine proves a clearance
 *   over a joint's whole travel, that proof replaces these sums and this file.
 */
export function constrainDoorDeadbolt(
  hardware: CreateDoorMeasuresHardware,
  build: AutoMovieArchetypeDoor.IBuild,
): readonly IAutoMovieModelConstraint<DoorDrawDimension>[] {
  const plate = hardware === "plate";
  const under = below(build)[hardware];
  return [
    {
      terms: {
        deadboltRise: 1,
        deadboltThumbturnLength: -0.5,
        ...under.terms,
      },
      minimum: under.minimum,
      reason: `The deadbolt's thumbturn, at any turn, clears the ${hardware} below it.`,
    },
    {
      terms: {
        deadboltRise: 1,
        height: -1,
        deadboltThumbturnLength: 0.5,
        ...(plate ? {} : { hardwareHeight: 1 }),
      },
      maximum: plate ? -build.pull.y : 0,
      reason:
        "The deadbolt's thumbturn, at any turn, stays below the leaf's top edge.",
    },
    {
      terms: { backset: 1, deadboltThumbturnLength: -0.5 },
      minimum: 0,
      reason:
        "The deadbolt's thumbturn, at any turn, stays inside the leaf's latch edge.",
    },
  ];
}

type Terms = IAutoMovieModelConstraint<DoorDrawDimension>["terms"];

/** What a thumbturn clears below it, above the hardware's own height. */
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
