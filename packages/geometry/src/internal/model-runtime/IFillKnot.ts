import type { closedMoments } from "../vessel-contents/closedMoments";

/** What a room holds at one share, in the frame of the room. */
export interface IFillKnot {
  /** Share of the room that is full. */
  readonly share: number;

  /** Height of the surface along its normal, metres. */
  readonly height: number;

  /** Volume, centre and principal moments per kilogram of what lies below the surface. */
  readonly moments: ReturnType<typeof closedMoments>;
}
