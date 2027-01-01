import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../../templates/architecture/AutoMovieArchetypeElevator";
import { elevatorComponents } from "./elevatorComponents";

/** A standalone elevator includes its landing trim and call station. */
export function declareElevatorPart(
  params: AutoMovieArchetypeElevator.IPartParams = {},
): IAutoMoviePartAssembly {
  return AutoMovieArchetypePart.assemble({
    ...elevatorComponents(params, "landing"),
    ports: {
      base: AutoMovieArchetypePart.ref("car", "base"),
      entrance: AutoMovieArchetypePart.ref("car", "entrance"),
      inside: AutoMovieArchetypePart.ref("car", "inside"),
      sillEdge: AutoMovieArchetypePart.ref("car", "sillEdge"),
      call: AutoMovieArchetypePart.ref("call", "call"),
      ...(params.rear ? { rearEntrance: AutoMovieArchetypePart.ref("car", "rearEntrance") } : {}),
    },
    sites: {
      entrance: AutoMovieArchetypePart.ref("car", "entrance"),
      inside: AutoMovieArchetypePart.ref("car", "inside"),
      sillEdge: AutoMovieArchetypePart.ref("car", "sillEdge"),
      call: AutoMovieArchetypePart.ref("call", "call"),
      ...(params.rear ? { rearEntrance: AutoMovieArchetypePart.ref("car", "rearEntrance") } : {}),
    },
  });
}
