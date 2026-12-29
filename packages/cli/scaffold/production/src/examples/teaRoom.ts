import {
  AutoMovieArchetypeSeat,
  AutoMovieArchetypeTable,
} from "@automovie/archetypes";
import { AutoMovieEnvironmentFocus } from "@automovie/environments";
import type { IAutoMovieEnvironmentFurnishing } from "@automovie/interface";

/** Four named seats around one table in a six-metre square room. */
export function teaRoom(): IAutoMovieEnvironmentFurnishing {
  const table = AutoMovieArchetypeTable.part({ kind: "dining", mass: 34 });
  const seat = AutoMovieArchetypeSeat.part({ kind: "dining", mass: 8 });
  return AutoMovieEnvironmentFocus.compose({
    room: { type: "size", width: 6, depth: 6 },
    focus: {
      id: "table",
      model: { part: table },
      relation: { type: "at", at: { x: 0, z: 0 } },
    },
    stations: {
      id: "seat",
      model: { part: seat },
      relation: { keys: ["north", "east", "south", "west"], gap: 0.5 },
    },
  });
}
