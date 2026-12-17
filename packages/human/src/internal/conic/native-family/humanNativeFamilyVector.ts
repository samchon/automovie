import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanConicSection,
} from "@automovie/interface";

import { humanNativeControlLawSection } from "../../calibration/native-control-law/humanNativeControlLawSection";
import { humanConicSectionDependents } from "../conic-section/humanConicSectionDependents";
import { humanConicSectionFrame } from "../conic-section/humanConicSectionFrame";
import { humanConicSectionNeighbours } from "../conic-section/humanConicSectionNeighbours";
import { humanConicSectionOffsets } from "../conic-section/humanConicSectionOffsets";
import { humanConicSectionPrepare } from "../conic-section/humanConicSectionPrepare";
import { humanConicSectionUnits } from "../conic-section/humanConicSectionUnits";
import { humanConicSectionUnplace } from "../conic-section/humanConicSectionUnplace";
import type { IVectorPlan } from "./IVectorPlan";

/**
 * Encode every affine original point/tangent back into its unchanged native layout. With a centre off the chart origin each point
 * becomes centre + scale·(point - centre); a section that stands on its median line has no v to move.
 */
export function humanNativeFamilyVector(
  values: readonly number[],
  plan: IVectorPlan,
  scale: AutoMovieVector2Tuple,
  centre: AutoMovieVector2Tuple = [0, 0],
): number[] {
  const layout: IAutoMovieHumanConicSection.ILayout = plan.layout;
  const moved: boolean = centre[0] !== 0 || centre[1] !== 0;
  if (!moved && scale[0] === scale[1]) {
    const units: IAutoMovieHumanConicSection.Unit[] = plan.units ??=
      humanConicSectionUnits(layout);
    return values.map((value: number, field: number): number =>
      units[field] === "mm" ? value * scale[0] : value,
    );
  }
  if (
    centre[1] !== 0 &&
    scale[1] !== 1 &&
    (layout.mirror ||
      layout.anchors.some((
        anchor: IAutoMovieHumanConicSection.IAnchor,
      ): boolean => anchor.mid === true))
  )
    throw new Error(
      "a section on its median line scales about a centre on that line: the centre's v must be 0",
    );
  const chain: IAutoMovieHumanConicSection.IChain = humanNativeControlLawSection(
    (plan.resolve ??= humanConicSectionPrepare(layout))(values),
    centre,
    [0, 0],
    scale,
  );
  const result: number[] = [...values];
  const offsets: IAutoMovieHumanConicSection.IOffsetsResult =
    plan.offsets ??= humanConicSectionOffsets(layout);
  const done: (AutoMovieVector2Tuple | null)[] = layout.anchors.map(
    (): null => null,
  );
  let previous: number = 0;
  layout.anchors.forEach((
    anchor: IAutoMovieHumanConicSection.IAnchor,
    k: number,
  ): void => {
    const f: number = offsets.at[k]!;
    const p: AutoMovieVector2Tuple = chain.input.points[k]!;
    const t: AutoMovieVector2Tuple = chain.input.tangents[k]!;
    if (anchor.kind === "u" || anchor.kind === "v") {
      result[f] = p[0];
      if (anchor.mid !== true) result[f + 1] = p[1];
      done[k] = p;
    } else if (anchor.kind === "f") {
      if (k === 0 || layout.anchors[k - 1]!.kind !== "f") previous = 0;
      const [before, after]: [number, number] = humanConicSectionFrame(k, layout);
      const read = humanConicSectionUnplace(
        chain.input.points[before]!,
        chain.input.points[after]!,
        p,
        Math.atan2(t[1], t[0]),
        previous,
      );
      result[f] = read.values[0];
      result[f + 1] = read.values[1];
      result[f + 2] =
        read.values[2] +
        2 *
          Math.PI *
          Math.round((values[f + 2]! - read.values[2]) / (2 * Math.PI));
      previous = read.t;
      done[k] = p;
    }
  });
  for (const k of (plan.dependents ??= humanConicSectionDependents(layout))) {
    const anchor: IAutoMovieHumanConicSection.IAnchor = layout.anchors[k]!;
    if (anchor.kind === "i") {
      const [before, after]: [number, number] = humanConicSectionNeighbours(
        k,
        done,
      );
      const a: AutoMovieVector2Tuple = chain.input.points[before]!;
      const b: AutoMovieVector2Tuple = chain.input.points[after]!;
      const t: AutoMovieVector2Tuple = chain.input.tangents[k]!;
      const raw: number =
        Math.atan2(t[1], t[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
      result[offsets.at[k]! + 1] =
        raw +
        2 *
          Math.PI *
          Math.round((values[offsets.at[k]! + 1]! - raw) / (2 * Math.PI));
    }
    done[k] = chain.input.points[k]!;
  }
  return result;
}
