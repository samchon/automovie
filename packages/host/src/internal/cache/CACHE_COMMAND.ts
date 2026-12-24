import type { IHostCommand } from "../command/IHostCommand";
import type { IHostCommandContext } from "../command/IHostCommandContext";
import { PAGE_ARCHIVE_LIMIT } from "../page/PAGE_ARCHIVE_LIMIT";
import { CACHE_OPTIONS } from "./CACHE_OPTIONS";
import { formatCacheBytes } from "./formatCacheBytes";

/** Show, trim or empty the prepared archives and compiler results of a production. */
export const CACHE_COMMAND: IHostCommand = {
  name: "cache",
  summary: "Show, trim or empty the prepared archives, such as skins, and the stored results of the compiler.",
  forms: ["cache [--trim | --empty]"],
  options: CACHE_OPTIONS,
  notes: [
    `The limit stands in package.json as automovie.archives: maximumBytes for all archives and compiler results together (${formatCacheBytes(PAGE_ARCHIVE_LIMIT.maximumBytes)} without it) and maximumDays since the last use (${PAGE_ARCHIVE_LIMIT.maximumDays} without it). Null means no limit. The host applies it after it stores one of them.`,
    "What was dropped is made again when a page needs it. Files of any other form in the same folders are never touched.",
  ],
  async run({ root, args }: IHostCommandContext): Promise<number> {
    const { runCacheCommand } = await import("./runCacheCommand");
    console.log(await runCacheCommand(root, args));
    return 0;
  },
};
