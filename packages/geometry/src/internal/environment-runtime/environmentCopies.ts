import type { IAutoMoviePartUse } from "@automovie/interface";

import { detachModelData } from "../model-runtime/detachModelData";
import type { IEnvironmentKind } from "./IEnvironmentKind";

/** Expand an object use before requesting singular models. Keep the authored ordinal for findings. */
export function environmentCopies(source: IEnvironmentKind.IUse["model"]) {
  if (!source || typeof source !== "object" || !("part" in source) || source.copies === undefined) return undefined;
  const { copies, ...common } = detachModelData<IAutoMoviePartUse>(source);
  return copies!.map(({ key, frame, seed, detail, values, choices }, index) => ({
    key,
    index,
    frame,
    model: {
      ...common,
      ...(seed !== undefined && { seed }),
      ...(detail !== undefined && { detail }),
      ...(values && { values: { ...common.values, ...values } }),
      ...(choices && { choices: { ...common.choices, ...choices } }),
    },
  }));
}
