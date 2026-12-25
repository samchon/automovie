import type { IImprintColumn } from "./IImprintColumn";

/** Reads the column with two lattice numbers, along x and z. */
export type ImprintColumns = (x: number, z: number) => IImprintColumn;
