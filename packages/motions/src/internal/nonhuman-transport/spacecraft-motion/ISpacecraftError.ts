import type {
  AutoMovieCoreMotionOrbit,
  IAutoMovieCoreKernelError,
} from "@automovie/core";

/** The course constraint diagnosed by the orbit or transfer kernel. */
export type ISpacecraftError = IAutoMovieCoreKernelError<AutoMovieCoreMotionOrbit.RefusalKind>;
