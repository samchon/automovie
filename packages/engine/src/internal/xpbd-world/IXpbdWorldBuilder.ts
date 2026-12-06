import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";

/**
 * What a binder reads and calls on a world: its bodies, colliders and joints in
 * creation order, and the builders that add more. A world satisfies it, and so
 * does a runtime joined to a world binding's arrays.
 */
export type IXpbdWorldBuilder = Pick<
  AutoMovieEngineXpbdWorld,
  "bodies" | "colliders" | "joints" | "createBody" | "createCollider" | "createJoint"
>;
