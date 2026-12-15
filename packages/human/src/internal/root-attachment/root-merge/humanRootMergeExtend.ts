import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicSection,
} from "@automovie/interface";

import type { AutoMovieHumanRootMerge } from "../../../generation/anatomy/AutoMovieHumanRootMerge";
import { humanConicSectionOffsets } from "../../conic/conic-section/humanConicSectionOffsets";

/**
 * The child carried back along its own path into the parent and closed
 * there.
 */
export function humanRootMergeExtend(
  family: IAutoMovieHumanConicLoft.IFamily,
  root: IRoot,
): IAutoMovieHumanConicLoft.IFamily {
  const at: number[] = humanConicSectionOffsets(family.layout).at;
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

type IRoot = AutoMovieHumanRootMerge.IRoot;

/** Rings a buried end is meshed in. */
const RINGS: number = 40;
