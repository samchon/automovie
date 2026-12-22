import { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { reachesPromise } from "./internal/reachesPromise";

const R = AutoMovieArchetypeMakeupItem.REFERENCE;

/** What a face needs of a compact, a brush and a mascara wand. */
export const makeupItemCases: Readonly<Record<string, IArchetypeCase>> = {
  "makeup-item-compact-open": {
    create: () => AutoMovieArchetypeMakeupItem.create({ location: { file: "src/executable/cases/makeupItemCases.ts", line: 12, column: 19 }, kind: "compactMirror", ...R.compactMirror }, 1),
    state: { lid: 150 },
    promises: [reachesPromise("lid", 150)],
  },
  "makeup-item-brush": {
    create: () => AutoMovieArchetypeMakeupItem.create({ location: { file: "src/executable/cases/makeupItemCases.ts", line: 17, column: 19 }, kind: "makeupBrush", ...R.makeupBrush }, 1),
    promises: [MASS_PROMISE],
  },
  "makeup-item-mascara-standing": {
    create: () => AutoMovieArchetypeMakeupItem.create({ location: { file: "src/executable/cases/makeupItemCases.ts", line: 21, column: 19 }, kind: "mascaraWand", ...R.mascaraWand }, 1),
    promises: [RESTING_PROMISE, MASS_PROMISE],
  },
  "makeup-item-bristle-thinner-than-ferrule": {
    create: () => AutoMovieArchetypeMakeupItem.create({ location: { file: "src/executable/cases/makeupItemCases.ts", line: 25, column: 19 }, kind: "makeupBrush", ...R.makeupBrush, ferruleDiameter: 0.5 }, 1),
    refused: true,
  },
  "makeup-item-mascara-drawn": {
    create: () => AutoMovieArchetypeMakeupItem.create({ location: { file: "src/executable/cases/makeupItemCases.ts", line: 29, column: 19 }, kind: "mascaraWand", ...R.mascaraWand }, 1),
    state: { wand: R.mascaraWand.stemLength + R.mascaraWand.brushLength },
    promises: [
      reachesPromise("wand", R.mascaraWand.stemLength + R.mascaraWand.brushLength),
    ],
  },
};
