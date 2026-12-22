import { AutoMovieArchetypeCompactMirror } from "../../models/props/household/AutoMovieArchetypeCompactMirror";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { reachesPromise } from "./internal/reachesPromise";

const R = AutoMovieArchetypeCompactMirror.REFERENCE;

/** What a hand needs of a clamshell compact and a hand mirror. */
export const compactMirrorCases: Readonly<Record<string, IArchetypeCase>> = {
  "compact-mirror-clamshell-resting": {
    create: () => AutoMovieArchetypeCompactMirror.create({ location: { file: "src/executable/cases/compactMirrorCases.ts", line: 12, column: 19 }, kind: "clamshellCompact", ...R.clamshellCompact }, 1),
    promises: [RESTING_PROMISE, MASS_PROMISE],
  },
  "compact-mirror-clamshell-open": {
    create: () => AutoMovieArchetypeCompactMirror.create({ location: { file: "src/executable/cases/compactMirrorCases.ts", line: 16, column: 19 }, kind: "clamshellCompact", ...R.clamshellCompact }, 1),
    state: { lidHinge: 150 },
    promises: [reachesPromise("lidHinge", 150)],
  },
  "compact-mirror-hand-mirror-resting": {
    create: () => AutoMovieArchetypeCompactMirror.create({ location: { file: "src/executable/cases/compactMirrorCases.ts", line: 21, column: 19 }, kind: "handMirror", ...R.handMirror }, 1),
    promises: [MASS_PROMISE],
  },
  "compact-mirror-frame-wider-than-mirror": {
    create: () => AutoMovieArchetypeCompactMirror.create({ location: { file: "src/executable/cases/compactMirrorCases.ts", line: 25, column: 19 }, kind: "handMirror", ...R.handMirror, frameWidth: 0.1 }, 1),
    refused: true,
  },
};
