import type { Axial } from "./Axial";
import type { Goal } from "./Goal";

/**
 * The authored axial goals, each axial bar's own or none.
 */
export type Goals = Readonly<Partial<Record<Axial, Goal>>>;
