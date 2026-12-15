import type { AutoMovieCoreMotionTraffic as Traffic } from "../../../motion/schedule/AutoMovieCoreMotionTraffic";
import type { IKernelRefusal } from "../../motion-validation/IKernelRefusal";

export type TrafficRefusal = IKernelRefusal<Traffic.RefusalKind>;
