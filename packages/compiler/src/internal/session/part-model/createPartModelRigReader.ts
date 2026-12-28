import type {
  IAutoMovieCompilerRequest,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsRigMaking } from "@automovie/kinematics";

import type { IDeclarationKey } from "../../rig-reading/IDeclarationKey";
import type { IMadeRig } from "../../rig-reading/IMadeRig";
import type { IRigReader } from "../../rig-reading/IRigReader";
import { errorsOf } from "../../rig-reading/errorsOf";
import { queryFindings } from "../../rig-reading/queryFindings";
import { rigAnswer } from "../../rig-reading/rigAnswer";
import type { IPartModelKey } from "./IPartModelKey";
import type { IPartModelQueries } from "./IPartModelQueries";

/**
 * Create a rig reader for `"part-model"` declarations backed by the session's shared
 * `partModel.compile` query, so that the rig is made of the model that is compiled anyway.
 */
export function createPartModelRigReader(
  openQueries: () => IPartModelQueries,
): IRigReader<"part-model"> {
  return (
    request: IAutoMovieCompilerRequest,
    key: IDeclarationKey<"part-model">,
  ): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> => {
    const queries: IPartModelQueries = openQueries();
    const input: IPartModelKey = {
      id: key.id,
      ...(key.scope === undefined ? {} : { scope: key.scope }),
    };
    const site: IAutoMovieCompilerRequest.ISite = { selection: key };
    const compiled = request.run(site, (context) => queries.compile(context, input));
    // The fill query already reports the compilation's findings.
    const fills = compiled.value?.scene.outputs?.some(({ to }) => to.type === "fill")
      ? request.run(site, (context) => queries.fills(context, input))
      : undefined;
    const { errors, warnings } = queryFindings([fills ?? compiled]);
    if (compiled.value === null)
      return { success: false, value: null, errors, warnings };
    const rig = AutoMovieKinematicsRigMaking.partModel(compiled.value, {
      fills: fills?.value ?? [],
    });
    return rigAnswer(
      rig.value,
      [...errors, ...errorsOf(rig)],
      [...warnings, ...(rig.warnings ?? [])],
    );
  };
}
