import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type {
  IAutoMovieLoftSectionSourceBinding,
} from "../../../geometry/loft/IAutoMovieLoftSectionSourceBinding";
import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";
import type { IAutoMovieLoftViewSource } from "../../../geometry/loft/IAutoMovieLoftViewSource";
import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import { jets as readJets } from "../engineLoftViewRead/jets";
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
      const jets: IAutoMovieResult<IAutoMovieLoftViewRead.IJets, IAutoMovieGeometryError, null> = readJets(
        data,
        layer.y,
      );
      return remember(layer, !jets.success ? readGeometryFailureReason(jets) : null);
    },
  );
  return { ...chain, nativeSource: { kind: "view", data, rows } };
}
