import type { IAutoMoviePartUse } from "@automovie/interface";

import { detachModelData } from "../model-runtime/detachModelData";
import { copyUseOf } from "../part-model/copyUseOf";
import type { IEnvironmentKind } from "./IEnvironmentKind";

interface IEnvironmentCopy {
  readonly key: string;
  readonly index: number;
  readonly frame: NonNullable<IAutoMoviePartUse["copies"]>[number]["frame"];
  readonly model: IAutoMoviePartUse;
}

/** Expand an object use before requesting singular models. Keep the authored ordinal for findings. */
export function environmentCopies(source: IEnvironmentKind.IUse["model"]): IEnvironmentCopy[] | undefined {
  if (!source || typeof source !== "object" || !("part" in source) || source.copies === undefined) return undefined;
  const { copies, ...common } = detachModelData<IAutoMoviePartUse>(source);
  return copies!.map((copy, index) => ({
    key: copy.key,
    index,
    frame: copy.frame,
    model: copyUseOf(common, copy),
  }));
}
