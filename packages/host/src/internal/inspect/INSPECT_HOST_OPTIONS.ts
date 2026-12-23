import type { IHostOption } from "../command/IHostOption";

/**
 * The options `automovie inspect` takes for itself. Every other option is a
 * key of the capture request grammar and becomes the page's address.
 */
export const INSPECT_HOST_OPTIONS: readonly IHostOption[] = [
  {
    name: "module",
    value: "<file>",
    text: "Module whose subjects(props) the page offers.",
  },
  {
    name: "props",
    value: "<json>",
    text: "JSON file subjects(props) is called with. Omit it to pass null.",
  },
  {
    name: "port",
    value: "<n>",
    text: "Port to serve on. Omit it to take a free one.",
  },
];
