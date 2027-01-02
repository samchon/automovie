import type {
  IAutoMovieCompilerRequest,
  IAutoMovieModelReader,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IDeclarationKey } from "../../rig-reading/IDeclarationKey";
import type { IMadeRig } from "../../rig-reading/IMadeRig";
import type { IRigReader } from "../../rig-reading/IRigReader";
import { errorsOf } from "../../rig-reading/errorsOf";
import { queryFindings } from "../../rig-reading/queryFindings";
import { rigAnswer } from "../../rig-reading/rigAnswer";
import type { IPartModelKey } from "./IPartModelKey";
import type { IPartModelQueries } from "./IPartModelQueries";
import { partKey } from "./partKey";

/**
 * Create a pure geometric animation rig reader for `"part-model"` declarations backed by the
 * session's shared `partModel.compile` query with `mass: "omit"`, skipping per-part mass,
 * inertia, and vessel fill calculations.
 */
export function createPartModelRigReader(
  openQueries: () => IPartModelQueries,
): IRigReader<"part-model"> {
  return (
    request: IAutoMovieCompilerRequest,
    key: IDeclarationKey<"part-model">,
  ): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> => {
    const queries: IPartModelQueries = openQueries();
    const input: IPartModelKey = partKey(key.id, key.scope);
    const site: IAutoMovieCompilerRequest.ISite = { selection: key };
    // Keep both reads in one request. Even a zero-capacity session keeps the assembly until it returns.
    const result = request.run<Rig, IAutoMovieModelReader.Finding, Rig | null>(site, (context) => {
      // Animation rig projection needs only geometry frames, joints, links, sites, controls,
      // and clearance solids — never per-part masses, moments of inertia, or vessel fills.
      const compiled = queries.compile(context, input, "omit");
      if (compiled.value === null)
        return { ...compiled, success: false, value: null, errors: compiled.success ? [] : compiled.errors };
      return {
        ...compiled,
        value: queries.rig(context, compiled.value, []),
      };
    });
    const { errors, warnings } = queryFindings([result]);
    if (result.value === null)
      return { success: false, value: null, errors, warnings };
    const rig = result.value;
    return rigAnswer(
      rig.value,
      [...errors, ...errorsOf(rig)],
      [...warnings, ...(rig.warnings ?? [])],
    );
  };
}

type Rig = ReturnType<IPartModelQueries["rig"]>;
