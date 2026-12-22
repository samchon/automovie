import type { AutoMovieCompilerModel } from "@automovie/compiler";

import { AutoMovieArchetypeFryingPan } from "../../../models/props/household/AutoMovieArchetypeFryingPan";
import { AutoMovieArchetypePetBowl } from "../../../models/props/household/AutoMovieArchetypePetBowl";
import type { ArchetypeCaptureSubjectFactory } from "../capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "../capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "../capture-subjects/createStillArchetypeCaptureSubject";

/** Kitchen, table and cleaning goods. */
export const householdTopicCaptures: Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> = {
  "frying-pan": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: AutoMovieArchetypeFryingPan.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 15, column: 13 }, ...AutoMovieArchetypeFryingPan.REFERENCE }, 1),
      "helper-handle": AutoMovieArchetypeFryingPan.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 16, column: 24 }, ...AutoMovieArchetypeFryingPan.REFERENCE, helperHandle: { length: 0.08, width: 0.11, thickness: 0.01 } }, 1),
    }),
  "pet-bowl": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      bowl: AutoMovieArchetypePetBowl.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 20, column: 13 }, ...AutoMovieArchetypePetBowl.REFERENCE.bowl, kind: "bowl" }, 1),
      foodScoop: AutoMovieArchetypePetBowl.create({ location: { file: "src/executable/internal/topics/householdTopicCaptures.ts", line: 21, column: 18 }, ...AutoMovieArchetypePetBowl.REFERENCE.foodScoop, kind: "foodScoop" }, 1),
    }),
};
