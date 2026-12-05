import type { ISockFaceProbe } from "./ISockFaceProbe";
import type { ISockObservedSolid } from "./ISockObservedSolid";

/**
 * Read a limb solid's signed distance to one swept sock face, metres.
 * Undefined denotes a pair proved clear.
 */
export type SockFaceClearance = (
  probe: ISockFaceProbe,
  limb: ISockObservedSolid,
) => number | undefined;
