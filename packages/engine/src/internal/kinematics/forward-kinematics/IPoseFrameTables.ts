import type { IPoseCompositionTables } from "./IPoseCompositionTables";

/**
 * Store each subtree as a contiguous interval in depth-first pre-order.
 *
 * This is the nested set layout of Godot's
 * `Skeleton3D::_update_bone_nested_set` in scene/3d/skeleton_3d.cpp (MIT).
 */
export interface IPoseFrameTables extends IPoseCompositionTables {
  /**
   * Each bone's subtree span: the bone at row r and its descendants are
   * exactly the rows [r, r + spans[r]).
   */
  spans: Int32Array;
}
