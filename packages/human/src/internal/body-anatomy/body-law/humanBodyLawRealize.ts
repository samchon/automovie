import type {
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import type { HumanSurfaceReader } from "./HumanSurfaceReader";
import { humanBodyLawDefine } from "./humanBodyLawDefine";
import { humanBodyLawSurface } from "./humanBodyLawSurface";

/** Realize one attached neutral body. Keep the definition private to this call. */
export function humanBodyLawRealize(
  params: IAutoMovieHumanParameters,
): ReturnType<HumanSurfaceReader> {
  const definition: ReturnType<typeof humanBodyLawDefine> = humanBodyLawDefine(
    params,
  );
  if (!definition.success) return definition;
  return { ...definition, value: humanBodyLawSurface(definition.value) };
}
