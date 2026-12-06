import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";

export type IXpbdWorldBindings = Pick<
  AutoMovieEngineXpbdWorld,
  | "gravity"
  | "bodies"
  | "colliders"
  | "joints"
  | "timestep"
  | "allowedError"
  | "contactFrequency"
  | "adoptJoint"
>;
