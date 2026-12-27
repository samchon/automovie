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
    const compiled = request.run({ selection: key }, (context) =>
      openQueries().compile(context, {
        id: key.id,
        ...(key.scope === undefined ? {} : { scope: key.scope }),
      }),
    );
    const { errors, warnings } = queryFindings([compiled]);
    if (compiled.value === null)
      return { success: false, value: null, errors, warnings };
    const rig = AutoMovieKinematicsRigMaking.partModel(compiled.value);
    return rigAnswer(
      rig.value,
      [...errors, ...errorsOf(rig)],
      [...warnings, ...(rig.warnings ?? [])],
    );
  };
}
