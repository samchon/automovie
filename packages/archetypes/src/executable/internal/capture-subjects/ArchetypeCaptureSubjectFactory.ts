import type { AutoMovieCompilerModel } from "@automovie/compiler";
import type { IArchetypeCaptureSubject } from "./IArchetypeCaptureSubject";

/** Build a capture subject when the draw host selects its name. */
export type ArchetypeCaptureSubjectFactory = (compiler: AutoMovieCompilerModel) => IArchetypeCaptureSubject;
