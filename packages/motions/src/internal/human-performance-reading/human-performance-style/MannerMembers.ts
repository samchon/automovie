import type { MannerPreference } from "./MannerPreference";

/** Distribute over action forms so a form without manner contributes no keys. */
export type MannerMembers<P> = P extends { manner?: infer M }
  ? Extract<keyof NonNullable<M>, MannerPreference>
  : never;
