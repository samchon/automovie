import type { AutoMovieCompilerModel } from "@automovie/compiler";

import { AutoMovieArchetypeFryingPan } from "../../../models/props/household/AutoMovieArchetypeFryingPan";
import type { ArchetypeCaptureSubjectFactory } from "../capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "../capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "../capture-subjects/createStillArchetypeCaptureSubject";

/** Kitchen, table and cleaning goods. */
export const householdTopicCaptures: Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> = {
  "frying-pan": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: AutoMovieArchetypeFryingPan.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 14, column: 13 }, ...AutoMovieArchetypeFryingPan.REFERENCE }, 1),
      "helper-handle": AutoMovieArchetypeFryingPan.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 15, column: 24 }, ...AutoMovieArchetypeFryingPan.REFERENCE, helperHandle: { length: 0.08, width: 0.11, thickness: 0.01 } }, 1),
    }),
};
