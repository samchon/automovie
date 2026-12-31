/** From one moment to another, or to the end of the staging. */
export function spanOf<const From, const To = null>(from: From, to: To | null = null) {
  return { type: "interval" as const, from, to };
}
