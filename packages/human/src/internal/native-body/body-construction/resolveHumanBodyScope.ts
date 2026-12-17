import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import type { IHumanBodyConstructionParams } from "../construction-params/IHumanBodyConstructionParams";
import type { placeHumanAssembly } from "../placement/placeHumanAssembly";
import { resolveHumanSourceScope } from "../source-scope/resolveHumanSourceScope";

/** Bind the wall domain and sampling of one anatomical role to the placed path. */
export function resolveHumanBodyScope(
  placed: ReturnType<typeof placeHumanAssembly>,
  name: keyof typeof placed.body,
  params: IHumanBodyConstructionParams,
  armEndMm: number,
): ReturnType<typeof resolveHumanSourceScope> {
  const family: IAutoMovieHumanConicLoft.IFamily = placed.body[name];
  const phaseTurn: IHumanBodyConstructionParams["sampling"]["phaseTurnRad"] =
    params.sampling.phaseTurnRad;
  if (name === "arm")
    return resolveHumanSourceScope(family, {
      kind: "arm",
      until: placed.station(family.name, armEndMm),
      ...(phaseTurn.arm === undefined ? {} : { turn: phaseTurn.arm }),
    });
  if (name === "hand" || name === "leg")
    return resolveHumanSourceScope(family, {
      kind: name,
      ...(phaseTurn[name === "hand" ? "arm" : "leg"] === undefined
        ? {}
        : { turn: phaseTurn[name === "hand" ? "arm" : "leg"] }),
    });
  if (name === "trunk" || name === "nose")
    return resolveHumanSourceScope(family, {
      kind: name,
      phase:
        name === "trunk"
          ? params.sampling.trunkPhaseRad
          : params.sampling.nosePhaseRad,
    });
  return resolveHumanSourceScope(family, { kind: name });
}
