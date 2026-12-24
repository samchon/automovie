import type { IHostOption } from "../command/IHostOption";

/** The options `automovie cache` takes. */
export const CACHE_OPTIONS: readonly IHostOption[] = [
  {
    name: "trim",
    value: null,
    text: "Drop what automovie.archives in package.json no longer allows.",
  },
  {
    name: "empty",
    value: null,
    text: "Drop every archive that no running server uses, and every compiler result.",
  },
];
