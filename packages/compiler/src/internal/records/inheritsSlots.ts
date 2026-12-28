/** Whether somebody put a numbered slot on the prototypes that every ordinary list reads in its holes. */
export function inheritsSlots(): boolean {
  // Numbered keys come first and in order, before every name.
  return [Array.prototype, Object.prototype].some((prototype) =>
    /^\d+$/u.test(Object.getOwnPropertyNames(prototype)[0]!));
}
