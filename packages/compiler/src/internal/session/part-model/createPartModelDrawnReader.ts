import type {
  IAutoMovieCompilerRequest,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IDeclarationKey } from "../../rig-reading/IDeclarationKey";
import type { IDrawnReader } from "../../rig-reading/IDrawnReader";
import type { IMadeRig } from "../../rig-reading/IMadeRig";
import { looseId } from "../../rig-reading/looseId";
import { modelDrawn } from "../../rig-reading/modelDrawn";
import { queryFindings } from "../../rig-reading/queryFindings";
import { rigAnswer } from "../../rig-reading/rigAnswer";
import type { IPartModelQueries } from "./IPartModelQueries";

/**
 * Create a drawn-offset reader for `"part-model"` declarations backed by the session's
 * shared `partModel.compile` and `partModel.appearance` queries.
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
    const compiled = request.run({ selection: key }, (context) =>
      openQueries().compile(context, queryKey),
    );
    if (compiled.value === null) {
      const { errors, warnings } = queryFindings([compiled]);
      return rigAnswer({}, errors, warnings);
    }
    const appearance = request.run({ selection: key }, (context) =>
      openQueries().appearance(context, queryKey),
    );
    const { errors, warnings } = queryFindings([compiled, appearance]);
    if (appearance.value === null) return rigAnswer({}, errors, warnings);
    const loose: ReadonlySet<string> = new Set(
      (rig.loose ?? []).flatMap((part): readonly string[] =>
        part.type === "joints"
          ? []
          : [
              part.id,
              ...(part.parts ?? []),
              ...(part.carries ?? []).map((one) => one.part),
            ],
      ),
    );
    const drawing = appearance.value.parts.filter(
      ({ id }) => !loose.has(id) && !loose.has(looseId(id)),
    );
    return rigAnswer(
      modelDrawn(
        {
          joints: compiled.value.joints,
          entity: null,
          fixedParts: compiled.value.fixedParts,
          lines: [],
        },
        rig.links,
        drawing,
        appearance.value.rig ?? null,
      ),
      errors,
      warnings,
    );
  };
}
