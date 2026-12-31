import type { assemblePartModel } from "./assemblePartModel";

export interface ICachedAssembly {
  readonly id: string;
  readonly omitted?: ReturnType<typeof assemblePartModel>;
  readonly full?: ReturnType<typeof assemblePartModel>;
}
