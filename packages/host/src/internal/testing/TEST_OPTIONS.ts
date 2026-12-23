import type { IHostOption } from "../command/IHostOption";

/** The options `automovie test` takes. */
export const TEST_OPTIONS: readonly IHostOption[] = [
  {
    name: "include",
    value: "<term...>",
    text: "Run only files whose name contains one of the terms.",
    repeats: true,
  },
  {
    name: "exclude",
    value: "<term...>",
    text: "Leave out files whose name contains one of the terms.",
    repeats: true,
  },
];
