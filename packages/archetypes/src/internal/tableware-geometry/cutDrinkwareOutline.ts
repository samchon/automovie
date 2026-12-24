import type { IDrinkwareStation } from "./IDrinkwareStation";

/** The part of a vessel's outline below a level, which ends exactly there. */
export function cutDrinkwareOutline(
  outline: readonly IDrinkwareStation[],
  level: number,
): readonly IDrinkwareStation[] {
  const next: number = outline.findIndex(({ at }) => at >= level);
  const above: IDrinkwareStation | undefined = outline[next];
  const below: IDrinkwareStation | undefined = outline[next - 1];
  if (above === undefined || below === undefined) return outline;
  const share: number = (level - below.at) / (above.at - below.at);
  const blend = (key: "floor" | "widest" | "end"): number =>
    below[key] + share * (above[key] - below[key]);
  return [
    ...outline.slice(0, next),
    {
      at: level,
      floor: blend("floor"),
      widest: blend("widest"),
      end: blend("end"),
    },
  ];
}
