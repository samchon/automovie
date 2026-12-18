import type { Angles } from "./Angles";

/** A body's joints by the bones a test names. */
export function keep(joints: Angles, pick: (bone: string) => boolean): Angles {
  return Object.fromEntries(
    Object.entries(joints).filter(([bone]: [string, unknown]): boolean =>
      pick(bone),
    ),
  ) as Angles;
}
