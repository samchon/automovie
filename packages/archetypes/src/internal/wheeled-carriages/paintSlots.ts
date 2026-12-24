/**
 * Give each part the color of the slot that it names. A part that states a color of its
 * own keeps it.
 *
 * @param look The color of each slot.
 */
export function paintSlots<Part extends { readonly color?: unknown }>(
  parts: readonly Part[],
  look: Readonly<Record<string, string>>,
): Part[] {
  return parts.map(
    (part): Part =>
      typeof part.color === "string"
        ? { ...part, color: look[part.color] ?? part.color }
        : part,
  );
}
