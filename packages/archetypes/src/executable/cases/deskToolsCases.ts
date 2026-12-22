import { AutoMovieArchetypeDeskTools } from "../../models/props/household/AutoMovieArchetypeDeskTools";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { reachesPromise } from "./internal/reachesPromise";

const R = AutoMovieArchetypeDeskTools.REFERENCE;

/** What desk work needs of its four tools. */
export const deskToolsCases: Readonly<Record<string, IArchetypeCase>> = {
  "desk-tools-stapler": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 12, column: 19 }, kind: "stapler", ...R.stapler }, 1),
    promises: [RESTING_PROMISE, MASS_PROMISE],
  },
  "desk-tools-stamp": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 16, column: 19 }, kind: "rubberStamp", ...R.rubberStamp }, 1),
    promises: [RESTING_PROMISE, MASS_PROMISE],
  },
  "desk-tools-ink-pad-open": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 20, column: 19 }, kind: "inkPad", ...R.inkPad }, 1),
    state: { lid: 120 },
    promises: [reachesPromise("lid", 120)],
  },
  "desk-tools-folder-open": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 25, column: 19 }, kind: "fileFolder", ...R.fileFolder }, 1),
    state: { frontCover: 180 },
    promises: [reachesPromise("frontCover", 180)],
  },
  "desk-tools-ink-pad-inset-past-middle": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 30, column: 19 }, kind: "inkPad", ...R.inkPad, inset: 0.05 }, 1),
    refused: true,
  },
  "desk-tools-stapler-pressed": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 34, column: 19 }, kind: "stapler", ...R.stapler }, 1),
    state: (model) => ({
      pressTop: model.affordances.find(({ id }) => id === "pressTop")!.travel!,
    }),
    promises: [
      {
        name: "the arm presses down to its travel",
        read: { type: "travel", joint: "pressTop" },
        equals: { read: { type: "size", site: "pressTop", of: "travel" } },
      },
    ],
  },
};
