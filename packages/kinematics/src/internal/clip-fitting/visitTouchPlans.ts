import type { IClipLink } from "./IClipLink";
import type { IClipTouch } from "./IClipTouch";
import { listTouchLinks } from "./listTouchLinks";

/** Retain indices only. Finish every use of one ancestor plan before preparing the next. */
export function visitTouchPlans(
  links: readonly IClipLink[],
  touches: readonly (Pick<IClipTouch, "point" | "support"> & {
    readonly entry: Pick<IClipTouch["entry"], "when">;
  })[],
  visit: (plan: ReturnType<typeof listTouchLinks>, contact: number) => void,
): void {
  const groups = new Map<string, number[]>();
  touches.forEach(({ entry, point, support }, contact) => {
    if (entry.when.type === "stated" && !entry.when.spans.some(({ start }) => start > 0)) return;
    const key = `${point.link}/${support.link}`;
    const known = groups.get(key);
    if (known) known.push(contact);
    else groups.set(key, [contact]);
  });
  for (const indices of groups.values()) {
    const plan = listTouchLinks(links, touches[indices[0]!]!, indices.length > 1);
    for (const contact of indices) visit(plan, contact);
  }
}
