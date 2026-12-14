import type { IAxis } from "./IAxis";

export type AxisReader = (t: number) => IAxis | undefined;
