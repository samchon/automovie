import type { IClipFrame } from "./IClipFrame";

/** Reads the recording at a second. `jumps` tells whether a track changes at once before the next one. */
export type ClipFrameReader = (time: number, jumps: boolean, stepTime?: number) => IClipFrame;
