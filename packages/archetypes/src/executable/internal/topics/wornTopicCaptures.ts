import type { AutoMovieCompilerModel } from "@automovie/compiler";

import { AutoMovieArchetypeSpectacles } from "../../../models/props/equipment/AutoMovieArchetypeSpectacles";
import type { ArchetypeCaptureSubjectFactory } from "../capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "../capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "../capture-subjects/createStillArchetypeCaptureSubject";

/** Garments and what a body wears or carries on it. */
export const wornTopicCaptures: Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> = {
  spectacles: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      open: AutoMovieArchetypeSpectacles.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 14, column: 13 }, ...AutoMovieArchetypeSpectacles.REFERENCE }, 1),
      leftFolded: {
        declaration: AutoMovieArchetypeSpectacles.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 16, column: 22 }, ...AutoMovieArchetypeSpectacles.REFERENCE }, 1),
        state: { leftHinge: [90] },
      },
      rightFolded: {
        declaration: AutoMovieArchetypeSpectacles.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 20, column: 22 }, ...AutoMovieArchetypeSpectacles.REFERENCE }, 1),
        state: { rightHinge: [90] },
      },
      folded: {
        declaration: AutoMovieArchetypeSpectacles.create({ location: { file: "src/executable/internal/topics/wornTopicCaptures.ts", line: 24, column: 22 }, ...AutoMovieArchetypeSpectacles.REFERENCE }, 1),
        state: { leftHinge: [90], rightHinge: [90] },
      },
    }),
};
