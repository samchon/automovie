import type { IAutoMoviePhysicalPlayback } from "@automovie/interface";

/** The archive header fields that lay out and break its stored records. */
export type IPhysicalPlaybackLayout = Pick<
  IAutoMoviePhysicalPlayback.IHeader,
  "end" | "rate" | "segments" | "held" | "contacts" | "impulses"
>;
