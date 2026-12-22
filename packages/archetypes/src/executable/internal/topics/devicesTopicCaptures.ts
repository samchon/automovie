import type { AutoMovieCompilerModel } from "@automovie/compiler";

import { AutoMovieArchetypePen } from "../../../models/props/equipment/AutoMovieArchetypePen";
import { AutoMovieArchetypePhone } from "../../../models/props/instrument/AutoMovieArchetypePhone";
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
  phone: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      released: AutoMovieArchetypePhone.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 25, column: 17 }, model: "iphone16" }, 1),
      pressed: {
        declaration: AutoMovieArchetypePhone.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 27, column: 22 }, model: "iphone16" }, 1),
        state: (affordances) => ({
          sideButton: [affordances.find(({ id }) => id === "sideButton")!.travel!],
        }),
      },
    }),
  stylus: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      stylus: AutoMovieArchetypeStylus.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 35, column: 15 }, ...AutoMovieArchetypeStylus.REFERENCE }, 1),
    }),
};
