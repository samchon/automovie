import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanNativeSourceSpec } from "./IHumanNativeSourceSpec";
import { equalHumanNativeSourceCaps } from "./equalHumanNativeSourceCaps";
import { equalHumanNativeSourceControls } from "./equalHumanNativeSourceControls";
import { readNamedHumanNativeSource } from "./readNamedHumanNativeSource";

/**
 * Admit the selected source against the invocation's unchanged material/cap binding.
 */
export function chooseHumanNativeSource(spec: IHumanNativeSourceSpec, family: IAutoMovieHumanConicLoft.IFamily, expected: IAutoMovieHumanConicLoft.IFamily,
  originals: ReadonlyMap<string, IAutoMovieViewPart>): IAutoMovieViewPart {
  const source: IAutoMovieViewPart = readNamedHumanNativeSource(
    spec,
    family.name,
  );
  const original: IAutoMovieViewPart | undefined = originals.get(family.name);
  if (!equalHumanNativeSourceControls(family, expected) ||
    !equalHumanNativeSourceCaps(family.tips?.[0], expected.tips?.[0]) ||
    !equalHumanNativeSourceCaps(family.tips?.[1], expected.tips?.[1]) || original === undefined ||
    source.pole !== original.pole || source.stations[0] !== original.stations[0] ||
    source.stations.at(-1) !== original.stations.at(-1))
    throw new Error("native authority material/cap binding mismatch: " + family.name);
  return source;
}
