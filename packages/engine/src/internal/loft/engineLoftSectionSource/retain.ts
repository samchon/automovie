import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import type {
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionSourceBinding,
  IAutoMovieLoftViewRead,
  IAutoMovieLoftViewSource,
  IAutoMovieGeometryError,
} from "@automovie/interface";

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
      const jets: IAutoMovieGeometryError.IResult<IAutoMovieLoftViewRead.IJets> = readJets(
        data,
        layer.y,
      );
      const fault: string | null = !jets.success
        ? readGeometryFailureReason(jets)
        : jets.value === null
          ? "The view source has no admitted layer jet."
          : null;
      return remember(layer, fault);
    },
  );
  return { ...chain, nativeSource: { kind: "view", data, rows } };
}
