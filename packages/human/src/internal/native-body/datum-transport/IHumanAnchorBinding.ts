import type { IHumanPlacingTable } from "../placement/IHumanPlacingTable";
import type { IHumanDatumWall } from "./IHumanDatumWall";

/** Reference frame ownership and optional wall transport for material datums. */
export interface IHumanAnchorBinding {
  /** Reference joints and local datum frames, in millimetres. */
  readonly reference: Pick<IHumanPlacingTable, "chain" | "points">;

  /** Point name to the moving child whose parent frame owns the point. */
  readonly anchors: Readonly<Record<string, string>>;

  /** Unanchored points of this frame follow the material wall, when present. */
  readonly wall?: IHumanDatumWall;
}
