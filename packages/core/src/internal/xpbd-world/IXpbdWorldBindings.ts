import type { AutoMovieCoreXpbdWorld } from "../../physics/AutoMovieCoreXpbdWorld";

export type IXpbdWorldBindings = Pick<
  AutoMovieCoreXpbdWorld,
  | "gravity"
  | "bodies"
  | "colliders"
  | "joints"
  | "timestep"
  | "allowedError"
  | "contactFrequency"
  | "adoptJoint"
>;
