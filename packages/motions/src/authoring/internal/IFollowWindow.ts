import type { IFollowSource } from "./IFollowSource";

/** Source seconds on the follower's unshifted clock and playback bounds. */
export interface IFollowWindow {
  partner: string;
  anchor: string | undefined;
  start: number;
  end?: number;
  delay: number;
  holdEnd: number;
  actionEnd: number;
  source?: IFollowSource;
}
