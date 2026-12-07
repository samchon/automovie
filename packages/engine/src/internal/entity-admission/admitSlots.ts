import type {
  IAutoMovieMotionSlot,
  IAutoMovieSite,
} from "@automovie/interface";

export function admitSlots<Site extends string>(
  slots: readonly IAutoMovieMotionSlot.ISlot<Site>[],
  sites: readonly IAutoMovieSite<string, Site>[],
): void {
  const ids: ReadonlySet<Site> = new Set(
    sites.map((site: IAutoMovieSite<string, Site>): Site => site.id),
  );
  const seen: Set<Site> = new Set();
  for (const slot of slots) {
    if (!ids.has(slot.site))
      throw new RangeError(`A slot names no site ${slot.site}`);
    if (seen.has(slot.site))
      throw new RangeError(`Site ${slot.site} has two slots`);
    seen.add(slot.site);
    if (slot.roles.length === 0)
      throw new RangeError(`Slot ${slot.site} admits no role`);
    if (!Number.isInteger(slot.capacity) || slot.capacity < 1)
      throw new RangeError(`Slot ${slot.site} needs a positive whole capacity`);
    if (slot.load < 0)
      throw new RangeError(`Slot ${slot.site} needs a load of at least zero`);
  }
}
