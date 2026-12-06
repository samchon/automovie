import type { PhysicalContactTargetRowList } from "./PhysicalContactTargetRowList";

export type IBindSelfRow = (key: (bone: string) => string) => PhysicalContactTargetRowList;
