import type { IPlanFacade } from "./IPlanFacade";
import type { IPlanShape } from "./IPlanShape";

/**
 * Closed internal choice of interior building or facade mass.
 */
export type IPlan = IPlanFacade | IPlanShape;
