import type {
  IHumanColliderPlacementPlaced,
} from "../collider-placement/IHumanColliderPlacementPlaced";
import type {
  IHumanDigitSegmentRead as IDigitSegmentRead,
} from "./IHumanDigitSegmentRead";

export type IHumanDigitColliderPlacement =
  IHumanColliderPlacementPlaced<IDigitSegmentRead>;
