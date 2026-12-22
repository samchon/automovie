import { AutoMovieArchetypePresentationTools } from "../../models/props/instrument/AutoMovieArchetypePresentationTools";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelEndPromise as travelPromise } from "./internal/travelEndPromise";

const create = AutoMovieArchetypePresentationTools.create;
const layout = AutoMovieArchetypePresentationTools.REFERENCE;
const file = "src/executable/cases/presentationToolsCases.ts";

/** What a hand and a board need of the presentation tools. */
export const presentationToolsCases: Readonly<Record<string, IArchetypeCase>> = {
  "presentationTools-marker": {
    create: () => create({ location: { file, line: 15, column: 19 }, kind: "whiteboardMarker", ...layout.whiteboardMarker }, 1),
    promises: [RESTING_PROMISE, facingPromise("tip", "x", 0)],
  },
  "presentationTools-marker-uncapped": {
    create: () => create({ location: { file, line: 19, column: 19 }, kind: "whiteboardMarker", ...layout.whiteboardMarker }, 1),
    state: travelEndState("cap"),
    promises: [travelPromise("cap")],
  },
  "presentationTools-eraser": {
    create: () => create({ location: { file, line: 24, column: 19 }, kind: "boardEraser", ...layout.boardEraser }, 1),
    promises: [RESTING_PROMISE, facingPromise("feltFace", "y", 180)],
  },
  "presentationTools-pointer": {
    create: () => create({ location: { file, line: 28, column: 19 }, kind: "laserPointer", ...layout.laserPointer }, 1),
    promises: [RESTING_PROMISE, facingPromise("emitterAxis", "x", 0)],
  },
  "presentationTools-pointer-pressed": {
    create: () => create({ location: { file, line: 32, column: 19 }, kind: "laserPointer", ...layout.laserPointer }, 1),
    state: travelEndState("thumbButton"),
    promises: [travelPromise("thumbButton")],
  },
  "presentationTools-short-cap": {
    create: () => create({ location: { file, line: 37, column: 19 }, kind: "whiteboardMarker", ...layout.whiteboardMarker, capLength: 0.004 }, 1),
    refused: true,
  },
};
