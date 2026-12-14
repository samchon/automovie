import type { IAutoMovieCurlChainUntilContact } from "@automovie/interface";

import type { ICurlLink } from "./ICurlLink";

/**
 * One curled chain with its bones' records.
 *
 * `member` marks each bone with a positive radius.
 */
export type ICurlChain = IAutoMovieCurlChainUntilContact.IInput["chains"][number] & {
  member: readonly boolean[];
  fits: boolean;
  links: readonly ICurlLink[];
};
