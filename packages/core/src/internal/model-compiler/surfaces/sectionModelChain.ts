import type {
  IAutoMovieModelShapeSkin,
  IAutoMovieVector3,
} from "@automovie/interface";

import { segmentShare } from "../../segment-geometry/segmentShare";
import { addScaled } from "../../vectors/vector3/addScaled";
import { distance } from "../../vectors/vector3/distance";
import { dot } from "../../vectors/vector3/dot";
import { normalize } from "../../vectors/vector3/normalize";
import { subtract } from "../../vectors/vector3/subtract";
import { type IModelOvalSize, sizeModelOval } from "../shapes/sizeModelOval";
import type { IModelSkinSection } from "./IModelSkinSection";
import type { ModelSegment } from "./joinModelBars";

/**
 * The sections of a chain, from its first end to its last.
 *
 * Each joint and each end of a reach is a place of a skeleton with its own
 * section and weights. Both change linearly between two places, as
 * `subdivide_base` of Blender `d34ae78609` (`source/blender/modifiers/intern/
 * MOD_skin.cc`) interpolates `skin_modifier_radius` and the vertex groups. A bar
 * between two reaches keeps one section and follows its part alone.
 *
 * Two reaches that fill a bar are refused, as MoveIt 2 `5399d2990c`
 * (BSD-3-Clause) refuses two corners no farther apart than the sum of their
 * blend radii (`pilz_industrial_motion_planner/src/command_list_manager.cpp`,
 * `checkRadiiForOverlap`).
 *
 * @param nodes The joints of the bars, as `joinModelBars` orders them.
 * @param body The axis of the body that buries the first end, if one does.
 * @param measure The length of a named bar, for a reach stated as its share.
 * @throws {Error} If the joints do not match the bars, a reach is not above 0
 *   or two reaches meet.
 */
export function sectionModelChain(
  chain: Omit<IAutoMovieModelShapeSkin.IChain, "type" | "sides">,
  nodes: readonly IAutoMovieVector3[],
  body: ModelSegment | null,
  measure: (part: string) => number,
): IModelSkinSection[] {
  const before: IMetred<IAutoMovieModelShapeSkin.IFirst> | undefined =
    chain.before === undefined ? undefined : metre(chain.before);
  const after: IMetred<IAutoMovieModelShapeSkin.IEnd> | undefined =
    chain.after === undefined ? undefined : metre(chain.after);
  const { bars } = chain;
  const joints: readonly IMetred<IAutoMovieModelShapeSkin.IJoint>[] = (
    chain.joints ?? []
  ).map(metre);
  if (joints.length !== bars.length - 1)
    throw new Error(
      `a chain of ${bars.length} bars has ${bars.length - 1} joints, not ${joints.length}`,
    );
  const directions: IAutoMovieVector3[] = bars.map((bar, k: number) => {
    const length: number = distance(nodes[k]!, nodes[k + 1]!);
    const taken: number =
      ((k === 0 ? before : joints[k - 1])?.reach ?? 0) +
      ((k === bars.length - 1 ? after : joints[k])?.reach ?? 0);
    if (!(taken < length))
      throw new Error(
        `its blends take ${taken} m of "${bar.part}", which is ${length} m long`,
      );
    return normalize(subtract(nodes[k + 1]!, nodes[k]!));
  });
  const sizes: readonly IModelOvalSize[] = bars.map(sizeModelOval);
  const sections: IModelSkinSection[] = [];
  const first: IAutoMovieModelShapeSkin.IBar = bars[0]!;
  const last: IAutoMovieModelShapeSkin.IBar = bars[bars.length - 1]!;

  if (before === undefined) sections.push(end(first, nodes[0]!));
  else {
    const { within }: IAutoMovieModelShapeSkin.IFirst = before;
    if (within !== undefined)
      sections.push({
        ...sizeModelOval(first),
        centre: bury(nodes[0]!, body!, within.depth),
        influences: [{ part: within.part, weight: 1 }],
      });
    blend(0, before, first, before.part, first.part);
  }
  for (const [k, joint] of joints.entries())
    blend(k + 1, joint, joint, bars[k]!.part, bars[k + 1]!.part);
  if (after === undefined) sections.push(end(last, nodes[bars.length]!));
  else blend(bars.length, after, last, last.part, after.part);
  return sections;

  /** A blend with its reach in metres. */
  function metre<Blend extends IAutoMovieModelShapeSkin.IBlend>(
    blend: Blend,
  ): IMetred<Blend> {
    const { reach } = blend;
    return {
      ...blend,
      reach: typeof reach === "number" ? reach : reach.share * measure(reach.part),
    };
  }

  /** The sections of one joint, on each side that has a bar. */
  function blend(
    node: number,
    { reach, steps }: IMetred<IAutoMovieModelShapeSkin.IBlend>,
    section: IAutoMovieModelShapeSkin.IOval,
    left: string,
    right: string,
  ): void {
    const middle: IModelOvalSize = sizeModelOval(section);
    if (!(reach > 0 && Number.isInteger(steps) && steps > 0))
      throw new Error(
        `a blend needs a reach and whole steps, not ${reach} m in ${steps}`,
      );
    for (
      let i: number = node === 0 ? 0 : -steps;
      i <= (node === bars.length ? 0 : steps);
      ++i
    ) {
      const share: number = i / steps;
      const side: number = i < 0 ? node - 1 : Math.min(node, bars.length - 1);
      const bar: IModelOvalSize = sizes[side]!;
      const near: number = 1 - Math.abs(share);
      sections.push({
        centre: addScaled(nodes[node]!, directions[side]!, share * reach),
        across: bar.across + (middle.across - bar.across) * near,
        along: bar.along + (middle.along - bar.along) * near,
        // A limb's frame beside a branch lies square to the limb's own edge.
        normal:
          node === 0 && i === 0 && before!.within !== undefined
            ? directions[0]
            : undefined,
        influences: [
          { part: left, weight: (1 - share) / 2 },
          { part: right, weight: (1 + share) / 2 },
        ].filter(({ weight }): boolean => weight > 0),
      });
    }
  }
}

/** A blend whose reach is in metres. */
type IMetred<Blend extends IAutoMovieModelShapeSkin.IBlend> = Omit<
  Blend,
  "reach"
> & { readonly reach: number };

/** The section at an end that passes into nothing. */
function end(
  bar: IAutoMovieModelShapeSkin.IBar,
  centre: IAutoMovieVector3,
): IModelSkinSection {
  return {
    ...sizeModelOval(bar),
    centre,
    influences: [{ part: bar.part, weight: 1 }],
  };
}

/** The point `depth` from a joint toward the nearest point of a body's axis. */
function bury(
  from: IAutoMovieVector3,
  [start, stop]: ModelSegment,
  depth: number,
): IAutoMovieVector3 {
  if (!(depth > 0)) throw new Error(`it is buried ${depth} m deep`);
  const span: IAutoMovieVector3 = subtract(stop, start);
  const axis: IAutoMovieVector3 = addScaled(
    start,
    span,
    segmentShare(dot(subtract(from, start), span), dot(span, span)),
  );
  const toward: IAutoMovieVector3 = subtract(axis, from);
  const reach: number = distance(axis, from);
  if (reach === 0)
    throw new Error("its first joint already lies on the axis of the body");
  return addScaled(from, toward, Math.min(1, depth / reach));
}
