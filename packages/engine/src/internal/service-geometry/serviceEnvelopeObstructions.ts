import type {
  IAutoMoviePropBox,
  IAutoMovieServiceEnvelopeObstructions,
  IAutoMovieServiceNode,
} from "@automovie/interface";

import { AutoMovieEngineProp } from "../../film/AutoMovieEngineProp";
import { serviceMaintenanceBounds } from "./serviceMaintenanceBounds";

/** Find the ordered node maintenance envelopes overlapping a world box. */
export function serviceEnvelopeObstructions(
  props: IAutoMovieServiceEnvelopeObstructions.IProps,
): string[] {
  return props.network.nodes
    .filter((node: IAutoMovieServiceNode): boolean => {
      const envelope: IAutoMoviePropBox | null = serviceMaintenanceBounds(node);
      return envelope !== null && AutoMovieEngineProp.propBoundsOverlap(props.bounds, envelope);
    })
    .map((node: IAutoMovieServiceNode): string => node.id);
}
