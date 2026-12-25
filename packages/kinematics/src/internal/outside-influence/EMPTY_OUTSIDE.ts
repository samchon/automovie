import type { IOutside } from "./IOutside";

/** Nothing that pushes from outside, as before anything was measured. */
export const EMPTY_OUTSIDE: IOutside = {
  bodies: [],
  influences: { forces: [], pushes: [] },
  loads: [],
};
