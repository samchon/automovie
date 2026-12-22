import type { AutoMovieCompilerModel } from "@automovie/compiler";

import { AutoMovieArchetypePen } from "../../../models/props/equipment/AutoMovieArchetypePen";
import { AutoMovieArchetypeStylus } from "../../../models/props/instrument/AutoMovieArchetypeStylus";
import { CLICK_PEN_INPUTS } from "../../cases/internal/CLICK_PEN_INPUTS";
import type { ArchetypeCaptureSubjectFactory } from "../capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "../capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "../capture-subjects/createStillArchetypeCaptureSubject";

/** Handheld devices, instruments and machines with controls. */
export const devicesTopicCaptures: Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> = {
  "click-pen": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      released: AutoMovieArchetypePen.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 16, column: 17 }, ...CLICK_PEN_INPUTS }),
      pressed: {
        declaration: AutoMovieArchetypePen.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 18, column: 22 }, ...CLICK_PEN_INPUTS }),
        state: { clickButton: [CLICK_PEN_INPUTS.clickButton.travel] },
      },
    }),
  stylus: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      stylus: AutoMovieArchetypeStylus.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 23, column: 15 }, ...AutoMovieArchetypeStylus.REFERENCE }, 1),
    }),
};
