import type { AutoMovieCoreMotionOrbit } from "../../motion/trajectory/AutoMovieCoreMotionOrbit";
import type { IKernelRefusal } from "../motion-validation/IKernelRefusal";

export type IOrbitAscentRefusal =
  IKernelRefusal<AutoMovieCoreMotionOrbit.RefusalKind>;
