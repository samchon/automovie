import type { RailCarriageDoorwayId } from "./RailCarriageDoorwayId";
import type { RailCarriageTruckId } from "./RailCarriageTruckId";

export type RailCarriageAffordance =
  | "threshold" | "doorway" | "aisle" | "seat" | "grabRail"
  | "overheadRail" | "stopButton" | "stopButtonFace"
  | `strapGrip${number}` | `strapPendulum${number}`
  | RailCarriageTruckId
  | `${RailCarriageTruckId}${"FrontAxle" | "RearAxle" | `MiddleAxle${number}`}`
  | RailCarriageDoorwayId
  | `${RailCarriageDoorwayId}Follower`;
