import type { IHostOption } from "../command/IHostOption";
import { PAGE_BACKEND_DEFAULT } from "./PAGE_BACKEND_DEFAULT";
import { PAGE_TIMEOUT_DEFAULT } from "./PAGE_TIMEOUT_DEFAULT";

/** Options of every command that draws a subject in the headless page. */
export const PAGE_DRAW_OPTIONS: readonly IHostOption[] = [
  {
    name: "backend",
    value: "gpu|software",
    text: "Draw with the graphics driver, or on the CPU for a machine without a GPU or output that must not vary by machine.",
    default: PAGE_BACKEND_DEFAULT,
  },
  {
    name: "timeout-ms",
    value: "<ms>",
    text: "Longest silence of the page in one navigation, subject preparation or draw call. Each progress report starts it again.",
    default: String(PAGE_TIMEOUT_DEFAULT),
  },
  {
    name: "supersample",
    value: "<count>",
    text: "Beauty samples per side of a pixel, a whole number the graphics device can hold; the renderer takes 2 without it. One disables beauty supersampling.",
  },
];
