import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";
import type { AutoMovieHumanSegmentScaling } from "../../../generation/AutoMovieHumanSegmentScaling";

type IScale = AutoMovieHumanSegmentScaling.IScale;

export function chain(
  base: readonly IAutoMovieHumanSegmentJoint[],
  scales: ReadonlyMap<string, IScale>,
): readonly IAutoMovieHumanSegmentJoint[] {
  for (const name of scales.keys())
    if (!base.some((joint: IAutoMovieHumanSegmentJoint): boolean => joint.name === name))
      throw new Error("segment scaling names a joint the chain lacks: " + name);
  let changed: boolean = false;
  const out: IAutoMovieHumanSegmentJoint[] = base.map((joint: IAutoMovieHumanSegmentJoint): IAutoMovieHumanSegmentJoint => {
    const scale: IScale | undefined = scales.get(joint.name);
    if (scale === undefined) return joint;
    if (scale.type === "uniform" && scale.ratio <= 0)
      throw new Error(`segment length ratio must be positive: ${joint.name}`);
    if (scale.type === "uniform" && scale.ratio === 1) return joint;
    const offset: AutoMovieVector3Tuple = scale.type === "uniform"
      ? AutoMovieHumanSegmentFrame.scale(joint.offset, scale.ratio)
      : scale.transform(joint.offset);
    if (offset === joint.offset) return joint;
    changed = true;
    return { ...joint, offset };
  });
  return changed ? out : base;
}
