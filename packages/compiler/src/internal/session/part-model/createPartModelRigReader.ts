import type { IAutoMovieGeometryPartCompiled } from "@automovie/geometry";
import type {
  IAutoMovieCompilerRequest,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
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
    // Keep both reads in one request. Even a zero-capacity session keeps the assembly until it returns.
    const result = request.run<IRigInputs, IAutoMovieModelReader.Finding, IRigInputs | null>(site, (context) => {
      // `AutoMovieKinematicsRigMaking.partModel` consumes per-part masses and moments (`"model"`)
      // and aggregates link inertia itself, so per-link inertia tables (`"full"`) are unnecessary.
      const compiled = queries.compile(context, input, "model");
      if (compiled.value === null)
        return { ...compiled, success: false, value: null, errors: compiled.success ? [] : compiled.errors };
      const fills = compiled.value.scene.outputs?.some(({ to }) =>
        to.type === "fill" && (to.density !== undefined || to.mass !== undefined))
        ? queries.fills(context, input)
        : undefined;
      // The fill query includes the compilation's findings.
      return {
        ...(fills ?? compiled),
        value: { compiled: compiled.value, fills: fills?.value ?? [] },
      };
    });
    const { errors, warnings } = queryFindings([result]);
    if (result.value === null)
      return { success: false, value: null, errors, warnings };
    const rig = AutoMovieKinematicsRigMaking.partModel(result.value.compiled, {
      fills: result.value.fills,
    });
    return rigAnswer(
      rig.value,
      [...errors, ...errorsOf(rig)],
      [...warnings, ...(rig.warnings ?? [])],
    );
  };
}

interface IRigInputs {
  readonly compiled: IAutoMovieGeometryPartCompiled;
  readonly fills: IAutoMovieModelProducts["fills"];
}
