import type { ISavedAnswer } from "./ISavedAnswer";

/** The answers that go into a product or come from one, while a session prepares it. */
export interface IArchiving {
  /** The answers of an earlier process, by computation, view and version. */
  readonly saved: ReadonlyMap<string, ISavedAnswer>;

  /** The answers that the product rests on now, under the same names. */
  readonly found: Map<string, ISavedAnswer>;

  /** Whether one of them was not saved, or not with the declarations of today. */
  fresh: boolean;
}
