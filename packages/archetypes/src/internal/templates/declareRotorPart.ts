import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { mountParts } from "./mountParts";
import type { IMountedPart } from "./IMountedPart";
import type { AutoMovieArchetypeRotor as Local } from "../../templates/AutoMovieArchetypeRotor";

/** One revolving hub with fixed members carried on its own ports. */
export function declareRotorPart(input: Local.IInput): IAutoMoviePartAssembly {
  const hubName = input.hubName ?? "hub";
  const hub: IMountedPart = { ...input.hub, joint: { type: "hinge", range: "endless" } };
  const slots = Object.fromEntries(Object.entries(input.members).map(([key, { socket, ...blade }]) =>
    [key, { ...blade, at: A.ref(hubName, socket) }]));
  return mountParts(input.base, input.body, { [hubName]: hub }, input.publish ?? {}, [{ slots }]);
}
