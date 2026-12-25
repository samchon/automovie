import type { IAdditionSlot } from "./IAdditionSlot";
import type { IAdditionWork } from "./IAdditionWork";
import type { IDrawnPart } from "./IDrawnPart";

/** Gather by coordinate what is added to it, in the order in which the coordinates are named. */
export function gatherSlots(
  works: readonly IAdditionWork[],
  drawn: readonly IDrawnPart[],
): readonly IAdditionSlot[] {
  const slots: Map<string, IAdditionSlot & { readonly uses: IAdditionSlot.IUse[]; readonly drawn: IDrawnPart[] }> = new Map();
  const slotOf = (body: number, coordinate: number) => {
    const slot = slots.get(`${body} ${coordinate}`) ??
      { body, coordinate, uses: [], drawn: [] };
    slots.set(`${body} ${coordinate}`, slot);
    return slot;
  };
  for (const work of works)
    for (const { body, coordinate, weight, delay } of work.uses)
      slotOf(body, coordinate).uses.push({ work, weight, delay });
  for (const one of drawn) slotOf(one.body, one.coordinate).drawn.push(one);
  return Array.from(slots.values());
}
