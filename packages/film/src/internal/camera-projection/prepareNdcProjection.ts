import type {
  IAutoMovieDeliveryCrop,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieDeliveryCropNdc } from "./IAutoMovieDeliveryCropNdc";

import type { INdcPoint } from "./INdcPoint";
import { deliveryCropNdc } from "./deliveryCropNdc";

export function prepareNdcProjection(
  halfY: number,
  aspect: number,
  crop: IAutoMovieDeliveryCrop | undefined,
): (local: IAutoMovieVector3) => INdcPoint {
  let gate: IAutoMovieDeliveryCropNdc;
  try {
    gate = deliveryCropNdc(crop);
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
  const centerX: number = (gate.left + gate.right) / 2;
  const centerY: number = (gate.bottom + gate.top) / 2;
  return (local): INdcPoint => {
    const depth: number = -local.z;
    const ndcX: number = local.x / (depth * halfY * aspect);
    const ndcY: number = local.y / (depth * halfY);
    return gate.whole
      ? { ndcX, ndcY, depth }
      : {
          ndcX: (ndcX - centerX) / gate.width,
          ndcY: (ndcY - centerY) / gate.height,
          depth,
        };
  };
}
