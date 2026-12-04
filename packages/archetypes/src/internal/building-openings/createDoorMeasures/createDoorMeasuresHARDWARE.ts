import type { Hardware } from "./Hardware";

/*
 * Every hardware, for a caller that reads one at run time.
 */
const HARDWARE: readonly Hardware[] = ["lever", "knob", "plate"];

export { HARDWARE as createDoorMeasuresHARDWARE };
