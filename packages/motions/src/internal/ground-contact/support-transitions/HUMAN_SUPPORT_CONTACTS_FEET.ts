import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

/*
 * The contacts the support rows share: the feet bearing on the floor, and a
 * part laid on the action's surface.
 */
/**
 * The feet, bearing anywhere on the floor the stance's solve lays them.
 */
export const HUMAN_SUPPORT_CONTACTS_FEET: readonly IAutoMovieMotionHumanSupport.IContact[] = [
  { part: "leftFoot", kind: "bear" },
  { part: "rightFoot", kind: "bear" },
];
