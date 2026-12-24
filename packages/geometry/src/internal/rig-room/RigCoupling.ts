import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** A coupling of any kind that a rig can state. */
export type RigCoupling = IAutoMovieResolvedRig.ICoupling | IAutoMovieResolvedRig.IRod | IAutoMovieResolvedRig.ISwing;
