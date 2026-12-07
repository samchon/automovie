import type { MeetingClaspShapeDistance } from "./MeetingClaspShapeDistance";

export interface IMeetingClaspPair {
  first: number;
  second: number;
  shapes: readonly MeetingClaspShapeDistance[];
}
