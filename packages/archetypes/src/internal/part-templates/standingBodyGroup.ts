import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { IStandingBodies } from "./IStandingBodies";
import { declareStandingBodies } from "./declareStandingBodies";

/** Attach one indexed pattern to the existing base, keeping its own joint ports and sites. */
export function standingBodyGroup(
  input: Pick<IStandingBodies, "base" | "bodies" | "joints">,
  layout?: "growth",
): IAutoMoviePartAssembly.IGroupBody {
  const part = declareStandingBodies(input, layout);
  const { [input.base]: carrier, ...uses } = part.uses;
  const { base: _base, ...ports } = part.ports!;
  const frame = carrier!.part;
  const { base: _origin, ...mounts } = frame.type === "frame" ? frame.ports : {};
  return {
    uses,
    joins: part.joins,
    ports,
    sites: part.sites,
    controls: part.controls,
    childPorts: { [input.base]: mounts },
    ...(frame.type === "frame" && frame.sites && { childSites: { [input.base]: frame.sites } }),
  };
}
