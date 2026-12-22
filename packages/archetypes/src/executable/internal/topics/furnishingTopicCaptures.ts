import type { AutoMovieCompilerModel } from "@automovie/compiler";

import { AutoMovieArchetypeGarmentStorage } from "../../../models/furniture/AutoMovieArchetypeGarmentStorage";
import type { ArchetypeCaptureSubjectFactory } from "../capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "../capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "../capture-subjects/createStillArchetypeCaptureSubject";

/** Furniture, bedding and room comfort. */
export const furnishingTopicCaptures: Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> = {
  "garment-storage": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      clothesHanger: AutoMovieArchetypeGarmentStorage.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 15, column: 22 }, kind: "clothesHanger", ...AutoMovieArchetypeGarmentStorage.REFERENCE.clothesHanger }, 1),
      garmentRack: AutoMovieArchetypeGarmentStorage.create({ location: { file: "src/executable/internal/topics/furnishingTopicCaptures.ts", line: 16, column: 20 }, kind: "garmentRack", ...AutoMovieArchetypeGarmentStorage.REFERENCE.garmentRack }, 1),
    }),
};
