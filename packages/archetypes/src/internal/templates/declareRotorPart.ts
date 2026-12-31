import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeRotor } from "../../templates/mechanisms/AutoMovieArchetypeRotor";
import type { IAutoMovieArchetypeMounted } from "../../templates/mechanisms/IAutoMovieArchetypeMounted";
import { mountParts } from "./mountParts";

/** One endless revolving hub with mounted members carried on its own ports. */
export function declareRotorPart(input: AutoMovieArchetypeRotor.IInput): IAutoMoviePartAssembly {
  const hubName: string = input.hubName ?? "hub";
  const hub: IAutoMovieArchetypeMounted.IMoving = {
    ...input.hub,
    joint: { type: "hinge", range: "endless" },
  };
  const slots: Record<string, IAutoMovieArchetypeMounted> = {};
  for (const [name, { socket, ...member }] of Object.entries(input.members))
    slots[name] = { ...member, at: AutoMovieArchetypePart.ref(hubName, socket) };
  return mountParts(
    input.base,
    input.body,
    { [hubName]: hub },
    input.publish ?? {},
    [{ slots }],
  );
}
