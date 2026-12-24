import type { IStorageLimit } from "../production/IStorageLimit";

/**
 * The limit of a production that states none. Both numbers are chosen, not
 * measured: the size of the store of solved poses, and a month, after which a
 * project has seldom kept its bodies unchanged.
 */
export const PAGE_ARCHIVE_LIMIT: IStorageLimit = {
  maximumBytes: 4 * 1024 ** 3,
  maximumDays: 30,
};
