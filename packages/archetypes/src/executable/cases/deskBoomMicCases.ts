import { AutoMovieArchetypeDeskBoomMic } from "../../models/music/AutoMovieArchetypeDeskBoomMic";
import type { IArchetypeCase } from "./IArchetypeCase";
import { facingPromise } from "./internal/facingPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelEndPromise as travelPromise } from "./internal/travelEndPromise";

const create = AutoMovieArchetypeDeskBoomMic.create;
const mic = AutoMovieArchetypeDeskBoomMic.REFERENCE;
const file = "src/executable/cases/deskBoomMicCases.ts";

/** What a desk and a speaker need of the boom microphone. */
export const deskBoomMicCases: Readonly<Record<string, IArchetypeCase>> = {
  "deskBoomMic-rest": {
    create: () => create({ location: { file, line: 14, column: 19 }, ...mic }, 1),
    promises: [facingPromise("deskClamp", "y", 180), facingPromise("popFilterFace", "z", 0)],
  },
  "deskBoomMic-turned": {
    create: () => create({ location: { file, line: 18, column: 19 }, ...mic }, 1),
    state: travelEndState("baseYaw"),
    promises: [travelPromise("baseYaw")],
  },
  "deskBoomMic-lowered": {
    create: () => create({ location: { file, line: 23, column: 19 }, ...mic }, 1),
    state: travelEndState("lowerPitch", "reverse"),
    promises: [travelPromise("lowerPitch", "reverse")],
  },
  "deskBoomMic-elbow-folded": {
    create: () => create({ location: { file, line: 28, column: 19 }, ...mic }, 1),
    state: travelEndState("upperPitch"),
    promises: [travelPromise("upperPitch")],
  },
  "deskBoomMic-head-tipped": {
    create: () => create({ location: { file, line: 33, column: 19 }, ...mic }, 1),
    state: travelEndState("headTilt", "reverse"),
    promises: [travelPromise("headTilt", "reverse")],
  },
  "deskBoomMic-head-below-shoulder": {
    create: () => create({ location: { file, line: 38, column: 19 }, ...mic, upperDrop: 0.5 }, 1),
    refused: true,
  },
};
