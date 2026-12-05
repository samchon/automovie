/**
 * A search's stop: seconds stood at each place, and how far to each side the
 * look goes, degrees from straight ahead (provisional: no study of search
 * pauses was read).
 */
export const HUMAN_PURSUIT_SEARCH: Readonly<ISEARCHItem> = {
  pause: 2,
  aside: 60,
};

/**
 * The record of `ISEARCHItem`'s site.
 */
type ISEARCHItem = { pause: number; aside: number };
