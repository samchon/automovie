/**
 * What a catalogue gives for one of its models.
 *
 * @param models The figures of each model, in the order of the catalogue.
 * @param name The model. Absent, it is the one in the middle of the catalogue.
 */
export function catalogued<Figures>(
  models: Readonly<Record<string, Figures>>,
  name?: string,
): Figures {
  const names: readonly string[] = Object.keys(models);
  const middle: string = names[Math.floor(0.5 * (names.length - 1))]!;
  return models[name ?? middle]!;
}
