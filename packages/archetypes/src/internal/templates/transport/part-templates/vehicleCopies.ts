import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { PartPoint } from "./mechanism/PartPoint";
import { partPort } from "./partPort";

/** One indexed mounting for each named solid of a vehicle's body. */
export function vehicleCopies(
  key: string,
  positions: Readonly<Record<string, PartPoint>>,
): IAutoMoviePartAssembly.IGroupBody {
  const rows = Object.entries(positions);
  return {
    childPorts: {
      body: Object.fromEntries(rows.map(([name, at]) => [`solid-${name}-${key}`, partPort(at, "support")])),
    },
    copies: Object.fromEntries(rows.map(([name]) => [`body-${name}`, [{ key }]])),
    joins: Object.fromEntries(rows.map(([name]) => [
      `body-${name}-${key}`,
      AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", `solid-${name}-${key}`), AutoMovieArchetypePart.ref(`body-${name}`, "origin", key)),
    ])),
  };
}
