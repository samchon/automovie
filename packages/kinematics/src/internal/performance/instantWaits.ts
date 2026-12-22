import type { IInstantWait } from "./IInstantWait";

/** Every instant of an action that a declaration waits for, by a cue or by a phase that lasts until it. */
export function instantWaits(waiter: string, value: unknown, found: IInstantWait[] = []): IInstantWait[] {
  if (typeof value !== "object" || value === null) return found;
  const { type, performer, anchor, name, against, event }: Readonly<Record<string, unknown>> = { ...value };
  if (type === "instant" && typeof performer === "string" && typeof anchor === "string")
    found.push({ waiter, performer, action: anchor, name: typeof name === "string" ? name : null });
  if (type === "until" && typeof against === "object" && against !== null &&
      "performer" in against && typeof against.performer === "string" &&
      "action" in against && typeof against.action === "string")
    found.push({ waiter, performer: against.performer, action: against.action, name: typeof event === "string" ? event : null });
  for (const held of Object.values(value)) instantWaits(waiter, held, found);
  return found;
}
