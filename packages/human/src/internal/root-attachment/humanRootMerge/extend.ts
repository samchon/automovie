import type { IAutoMovieHumanConicLoft, IAutoMovieHumanConicSection } from "@automovie/interface";
import { AutoMovieHumanConicSection } from "../../../generation/AutoMovieHumanConicSection";
import type { AutoMovieHumanRootMerge } from "../../../generation/AutoMovieHumanRootMerge";

type IRoot = AutoMovieHumanRootMerge.IRoot;

export function extend(
  family: IAutoMovieHumanConicLoft.IFamily,
  root: IRoot,
): IAutoMovieHumanConicLoft.IFamily {
  const at: number[] = AutoMovieHumanConicSection.offsets(family.layout).at;
  const share: Map<number, number> = new Map();
  let quarter: number = 0;
  family.layout.anchors.forEach(
    (anchor: IAutoMovieHumanConicSection.IAnchor, k: number): void => {
      if (anchor.kind !== "u" && anchor.kind !== "v") return;
      share.set(
        anchor.kind === "u" ? at[k]! : at[k]! + 1,
        root.reach[quarter]!,
      );
      ++quarter;
    },
  );
  return {
    ...family,
    knots: [root.station, ...family.knots],
    values: family.values.map((row: number[], k: number): number[] => [
      row[0]! * (share.get(k) ?? 1),
      ...row,
    ]),
    tips: [
      {
        from: root.station,
        tip: root.station - root.bury,
        covered: true,
        rings: RINGS,
      },
      family.tips?.[1] ?? null,
    ],
  };
}

/** Rings a buried end is meshed in. */
const RINGS: number = 40;
