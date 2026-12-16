import { compileDribble } from "./compileDribble";

/** Bind a palm path and its guarded rebound launches to one court clock. */
export const prepareDribble: ReturnType<typeof compileDribble> = compileDribble();
