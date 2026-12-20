import type { IRecurringForm } from "./IRecurringForm";

export interface IRecurringSpan {
  readonly start: number;
  readonly end: number;
  readonly form: IRecurringForm;
}
