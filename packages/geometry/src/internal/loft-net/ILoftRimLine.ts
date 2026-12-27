import type { ILoftRimMeeting } from "./ILoftRimMeeting";

/** A line along the part that comes out, with its turn counted on from the line before. */
export interface ILoftRimLine {
  /** Material shares on both parts, in the order of the places. */
  readonly holds?: readonly [number, number] | undefined;
  readonly along: number;
  readonly turn: number;
  readonly met: ILoftRimMeeting;
}
