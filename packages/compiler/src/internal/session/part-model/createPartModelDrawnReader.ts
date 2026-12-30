import type {
  IAutoMovieCompilerRequest,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsRigMaking } from "@automovie/kinematics";

import type { IDeclarationKey } from "../../rig-reading/IDeclarationKey";
import type { IDrawnReader } from "../../rig-reading/IDrawnReader";
import type { IMadeRig } from "../../rig-reading/IMadeRig";
import { queryFindings } from "../../rig-reading/queryFindings";
import { rigAnswer } from "../../rig-reading/rigAnswer";
import type { IPartModelQueries } from "./IPartModelQueries";

/**
 * Measure the realized drawing in the same snapshot as its link bindings.
 */
export function createPartModelDrawnReader(
  openQueries: () => IPartModelQueries,
): IDrawnReader<"part-model"> {
  return (
    request: IAutoMovieCompilerRequest,
    key: IDeclarationKey<"part-model">,
    rig: IMadeRig,
  ): IAutoMovieStagingResult<
    Readonly<Record<string, number>>,
    Readonly<Record<string, number>>
  > => {
    const queryKey = {
      id: key.id,
      ...(key.scope === undefined ? {} : { scope: key.scope }),
    };
    const drawing = request.run({ selection: key }, (context) =>
      openQueries().drawing(context, queryKey),
    );
    const { errors, warnings } = queryFindings([drawing]);
    if (drawing.value === null) return rigAnswer({}, errors, warnings);
    const { scene, joints, fixedParts, lines } = drawing.value;
    return rigAnswer(
      AutoMovieKinematicsRigMaking.drawn({
        source: { joints, entity: null, fixedParts, lines },
        rig,
        scene,
      }),
      errors,
      warnings,
    );
  };
}
