import type { assemblePartModel } from "./assemblePartModel";

export interface ICachedAssembly {
  readonly id: string;
  readonly rig?: ReturnType<typeof assemblePartModel>;
  readonly omitted?: ReturnType<typeof assemblePartModel>;
  readonly full?: ReturnType<typeof assemblePartModel>;
}
