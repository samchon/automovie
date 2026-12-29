import type { modelForms } from "./modelForms";

/** Resolve operands before entering the caller's query. Only data crosses that boundary. */
export type IPreparedPatternInput = Parameters<typeof modelForms>[0] & {
  readonly withinForms?: ReturnType<typeof modelForms>;
  readonly elementForms?: ReturnType<typeof modelForms>;
};
