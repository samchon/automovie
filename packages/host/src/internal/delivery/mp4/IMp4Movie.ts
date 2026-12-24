import type { IMp4Track } from "./IMp4Track";

/** An MP4 or QuickTime file's headers as plain data. */
export interface IMp4Movie {
  /** The `ftyp` brands; blank and empty when the file has no such box. */
  brands: {
    major: string;
    compatible: string[];
  };

  /** Movie ticks per second, the clock of every edit's length. */
  timescale: number;

  /** Every track in file order, which is also FFmpeg's stream order. */
  tracks: IMp4Track[];
}
