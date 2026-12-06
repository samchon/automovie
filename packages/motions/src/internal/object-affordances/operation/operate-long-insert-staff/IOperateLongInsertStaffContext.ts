import type { IOperateLongInsertStaffContextPropResult } from "./IOperateLongInsertStaffContextPropResult";

export interface IOperateLongInsertStaffContext {
  prop: (subject: string) => IOperateLongInsertStaffContextPropResult;
}
