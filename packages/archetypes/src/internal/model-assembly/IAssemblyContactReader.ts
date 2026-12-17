import type { IAssemblyContactModel } from "./IAssemblyContactModel";
import type { IAssemblyContactReport } from "./IAssemblyContactReport";

/** One evaluation on an admitted pose. No transformed geometry survives it. */
export type IAssemblyContactReader = (
  model: IAssemblyContactModel,
  maxPairs?: number,
) => IAssemblyContactReport;
