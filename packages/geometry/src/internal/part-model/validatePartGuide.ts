import type {
  IAutoMovieModelProducts,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { length } from "../vectors/vector3";
import type { IGuideSeparation } from "./IGuideSeparation";
import type { IGuideStep } from "./IGuideStep";
import { foldGuideSteps } from "./foldGuideSteps";
import { measureGuideSeparation } from "./measureGuideSeparation";

/**
 * Tell a guide whose two ports part farther than its gap somewhere in the travel of the
 * joints between them. It adds no joint of its own.
 *
 * Every joint takes its whole travel on its own, so a coupling between them is not read.
 */
export function validatePartGuide(
  portA: IAutoMovieGeometryPartCompiled.IPort,
  portB: IAutoMovieGeometryPartCompiled.IPort,
  gap: number,
  joints: ReadonlyMap<string, IAutoMovieModelProducts.IJoint>,
  jointHomes: ReadonlyMap<string, number>,
  linkFrames: ReadonlyMap<string, IAutoMovieTransform>,
  linkParents: ReadonlyMap<string, string | null>,
  path: readonly (string | number)[],
  issues: ModelIssues,
): void {
  if (gap >= 0 && gap !== Infinity) {
    // Valid nonnegative gap bound.
  } else {
    issues.tell(
      "model.assembly",
      "range",
      [...path, "gap"],
      `Expected a nonnegative guide gap in metres; received ${gap} m.`,
      gap,
    );
    return;
  }
  const from: IAutoMovieVector3 = portA.restFrame.translation;
  const to: IAutoMovieVector3 = portB.restFrame.translation;
  const rawSteps: readonly IGuideStep[] = readSteps();
  let reach: number = Math.max(gap, length(from), length(to));
  for (const step of rawSteps) {
    reach = Math.max(reach, length(step.origin));
    if (!step.turns) {
      reach = Math.max(reach, Math.abs(step.range[0]), Math.abs(step.range[1]));
    }
  }
  const near: number = reach > 0 ? weldDistance(reach) : 0;
  const steps: readonly IGuideStep[] = foldGuideSteps(rawSteps, from, to, near);
  const { greatest, bound, settled, poses }: IGuideSeparation =
    measureGuideSeparation(steps, from, to, gap + near);
  if (greatest > gap + near)
    issues.tell(
      "model.assembly",
      "range",
      [...path, "gap"],
      `Guide ports separate by ${greatest} m across stroke, exceeding allowed gap ${gap} m.`,
      greatest,
    );
  else if (!settled)
    issues.warn(
      "model.assembly",
      "unsupported",
      [...path, "gap"],
      `The ${steps.length} joints between the guide ports part them by at least ${greatest} m and at most ${bound} m. ${poses} poses did not settle whether that exceeds ${gap} m.`,
      gap,
      `State a gap of at least ${bound} m, or guide ports with fewer joints between them.`,
    );

  /** The joints on the way from the first port over the link that both hang on to the second. */
  function readSteps(): readonly IGuideStep[] {
    const chainA: readonly string[] = ancestors(portA.link, linkParents);
    const chainB: readonly string[] = ancestors(portB.link, linkParents);
    const onB: ReadonlySet<string> = new Set(chainB);
    const common: string | undefined = chainA.find((link) => onB.has(link));
    const until = (chain: readonly string[]): readonly string[] =>
      common === undefined ? chain : chain.slice(0, chain.indexOf(common));
    return [
      ...until(chainA).flatMap((link) => readStep(link, true)),
      ...[...until(chainB)].reverse().flatMap((link) => readStep(link, false)),
    ];
  }

  /** A joint that carries the first port moves the second one the other way against it. */
  function readStep(link: string, carriesFirst: boolean): readonly IGuideStep[] {
    const joint: IAutoMovieModelProducts.IJoint | undefined = joints.get(link);
    if (joint === undefined) return [];
    const { direction, unit, range } = joint.axes[0]!;
    const { translation, rotation }: IAutoMovieTransform = linkFrames.get(link)!;
    const home: number = jointHomes.get(link) ?? 0;
    const turns: boolean = unit === "deg";
    const [least, most]: readonly [number, number] =
      range !== null ? [range[0] - home, range[1] - home] : turns ? [-180, 180] : [0, 0];
    return [{
      turns,
      origin: translation,
      axis: rotateVector(rotation, direction),
      range: carriesFirst ? [-most, -least] : [least, most],
    }];
  }
}

function ancestors(
  link: string,
  linkParents: ReadonlyMap<string, string | null>,
): readonly string[] {
  const result: string[] = [];
  for (
    let cursor: string | null | undefined = link;
    cursor !== null && cursor !== undefined;
    cursor = linkParents.get(cursor)
  )
    result.push(cursor);
  return result;
}
