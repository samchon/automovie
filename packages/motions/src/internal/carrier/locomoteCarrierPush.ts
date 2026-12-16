import { compileMotionLocomotion } from "../motion-compiler/composition/compileMotionLocomotion";

/** The pushing walk is fitted before its roll and settle clock places it. */
export const locomoteCarrierPush: ReturnType<typeof compileMotionLocomotion> = compileMotionLocomotion();
