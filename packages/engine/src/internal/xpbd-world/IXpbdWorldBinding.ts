import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";

/**
 * What a world's snapshot writes and reads: its settings, its bodies,
 * colliders and joints in creation order, its warm contacts and its next
 * handle. A world is one, and so are a world runtime's bindings joined to
 * that runtime's contacts, joints and handles.
 */
export type IXpbdWorldBinding = Pick<
  AutoMovieEngineXpbdWorld,
  | "gravity"
  | "bodies"
  | "colliders"
  | "joints"
  | "timestep"
  | "allowedError"
  | "contactFrequency"
  | "adoptJoint"
  | "adoptContacts"
  | "lastContacts"
  | "resume"
>;
