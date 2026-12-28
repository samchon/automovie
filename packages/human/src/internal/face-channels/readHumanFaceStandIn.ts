import { HUMAN_FACE_STAND_INS } from "./HUMAN_FACE_STAND_INS";

const ROWS: Readonly<Partial<Record<string, readonly (readonly [string, number])[]>>> = HUMAN_FACE_STAND_INS;

/** What a face shows for a channel that it lacks, or nothing for a channel of the 52 and an unknown name. */
export function readHumanFaceStandIn(
  channel: string,
): readonly (readonly [string, number])[] | undefined {
  return Object.hasOwn(ROWS, channel) ? ROWS[channel] : undefined;
}
