import type { IAutoMovieLoftChain, IAutoMovieLoftSectionSourceBinding, IAutoMovieLoftViewRead, IAutoMovieLoftViewSource, IAutoMovieResult } from "@automovie/interface";
import { AutoMovieEngineLoftViewRead } from "../../../geometry/AutoMovieEngineLoftViewRead";

import { remember } from "./remember";

/** Bind a view source's station jets to every layer of a chain. */
export function retain(
  chain: IAutoMovieLoftChain,
  data: IAutoMovieLoftViewSource.ISource,
): IAutoMovieLoftChain {
  const rows: IAutoMovieLoftSectionSourceBinding[] = chain.layers.map(
    (
      layer: IAutoMovieLoftChain.ILayer,
    ): IAutoMovieLoftSectionSourceBinding => {
      const jets: IAutoMovieResult<IAutoMovieLoftViewRead.IJets> =
        AutoMovieEngineLoftViewRead.jets(data, layer.y);
      return remember(layer, !jets.success ? jets.reason : null);
    },
  );
  return { ...chain, nativeSource: { kind: "view", data, rows } };
}
