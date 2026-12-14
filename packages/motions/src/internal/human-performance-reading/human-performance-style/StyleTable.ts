import type { IStyleActionParams } from "./IStyleActionParams";
import type { MannerMembers } from "./MannerMembers";
import type { MannerPreference } from "./MannerPreference";

/** Require every admitted control and reject every other one, even in shared rows. */
export type StyleTable = {
  readonly [K in keyof IStyleActionParams]: Readonly<
    Record<MannerMembers<IStyleActionParams[K]>, true> &
      Partial<Record<Exclude<MannerPreference, MannerMembers<IStyleActionParams[K]>>, never>>
  >;
};
