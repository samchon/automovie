import type { IJumpStateState } from "./IJumpStateState";

export interface IJumpAirborneFixed {
  start: Pick<IJumpStateState, "root" | "joints" | "legs">;
  end: Pick<IJumpStateState, "joints" | "legs">;
}
