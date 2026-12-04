import type { ILevel } from "./ILevel";
import type { IStair } from "./IStair";

/** The `kind: "plan"` variant of `IPlan`. */
export interface IPlanShape {
  readonly kind: "plan";
  readonly levels: readonly ILevel[];
  readonly stairs: readonly IStair[];
  readonly wall: number;
  readonly slab: number;
  readonly color: string;
}
