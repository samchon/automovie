import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

export type DriveStation = (instant: Reader.IInstant) =>
  Pick<Reader.ISubject, "root" | "velocity" | "angularVelocity"> | undefined;
