import type { AutoMovieCompilerModel } from "@automovie/compiler";

import { AutoMovieArchetypePen } from "../../../models/props/equipment/AutoMovieArchetypePen";
import { AutoMovieArchetypeLaptop } from "../../../models/props/instrument/AutoMovieArchetypeLaptop";
import { AutoMovieArchetypePhone } from "../../../models/props/instrument/AutoMovieArchetypePhone";
import { AutoMovieArchetypeStylus } from "../../../models/props/instrument/AutoMovieArchetypeStylus";
import { CLICK_PEN_INPUTS } from "../../cases/internal/CLICK_PEN_INPUTS";
import { KEYBOARD_INPUTS } from "../../cases/internal/KEYBOARD_INPUTS";
import type { ArchetypeCaptureSubjectFactory } from "../capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "../capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "../capture-subjects/createStillArchetypeCaptureSubject";

const LAPTOP_PALM_REST = {
  depth: 0.07,
  trackpadWidth: 0.1,
  trackpadDepth: 0.055,
} as const;

/** Handheld devices, instruments and machines with controls. */
export const devicesTopicCaptures: Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> = {
  "click-pen": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      released: AutoMovieArchetypePen.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 25, column: 17 }, ...CLICK_PEN_INPUTS }),
      pressed: {
        declaration: AutoMovieArchetypePen.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 27, column: 22 }, ...CLICK_PEN_INPUTS }),
        state: { clickButton: [CLICK_PEN_INPUTS.clickButton.travel] },
      },
    }),
  laptop: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      open: AutoMovieArchetypeLaptop.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 33, column: 13 }, ...KEYBOARD_INPUTS.laptop, model: "air13", palmRest: LAPTOP_PALM_REST }),
      closed: {
        declaration: AutoMovieArchetypeLaptop.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 35, column: 22 }, ...KEYBOARD_INPUTS.laptop, model: "air13", palmRest: LAPTOP_PALM_REST }),
        state: (affordances) => ({
          hinge: [affordances.find(({ id }) => id === "hinge")!.travel!],
        }),
      },
      pressed: {
        declaration: AutoMovieArchetypeLaptop.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 41, column: 22 }, ...KEYBOARD_INPUTS.laptop, model: "air13", palmRest: LAPTOP_PALM_REST }),
        state: (affordances) => ({
          powerButton: [affordances.find(({ id }) => id === "powerButton")!.travel!],
        }),
      },
    }),
  phone: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      released: AutoMovieArchetypePhone.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 49, column: 17 }, model: "iphone16" }, 1),
      pressed: {
        declaration: AutoMovieArchetypePhone.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 51, column: 22 }, model: "iphone16" }, 1),
        state: (affordances) => ({
          sideButton: [affordances.find(({ id }) => id === "sideButton")!.travel!],
        }),
      },
    }),
  stylus: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      stylus: AutoMovieArchetypeStylus.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 59, column: 15 }, ...AutoMovieArchetypeStylus.REFERENCE }, 1),
    }),
};
