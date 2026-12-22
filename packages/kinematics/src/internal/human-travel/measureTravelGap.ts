import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionFrameTarget,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { ITravelGap } from "./ITravelGap";
import type { ITravelRequest } from "./ITravelRequest";
import { turnThroughGap } from "./turnThroughGap";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * Measure the gap that a route passes through against the body.
 *
 * @returns `null` where the route names no gap. A refusal where the surfaces do
 *   not face each other or the turned body is wider than the gap.
 */
export function measureTravelGap(
  { part: { props: { between } }, lengths, resolved }: Pick<ITravelRequest, "part" | "lengths" | "resolved">,
): IAutoMovieResult<ITravelGap | null, Registry.IRelative<string>, null> {
  if (!between) return { success: true, value: null };
  function refuse(kind: string, value: string | number, expected: string, reason: string, ...path: string[]): IAutoMovieResult.IFailure<null, Registry.IRelative<string>> {
    return motionFailure("motion.travel", kind, value, expected, reason, ["props", "between", ...path]);
  }
  const first: IAutoMovieRigidTransform | undefined = resolved?.between?.first ?? placed(between.first);
  const second: IAutoMovieRigidTransform | undefined = resolved?.between?.second ?? placed(between.second);
  for (const [name, frame] of [["first", first], ["second", second]] as const)
    if (!frame) return refuse("reference", name, "a placed frame", "A side of the gap has no place when the route opens.", name);
  const across: IAutoMovieVector3 = V.horizontal(V.subtract(second!.position, first!.position));
  const [out, back]: readonly IAutoMovieVector3[] = [first!, second!].map(({ rotation }): IAutoMovieVector3 => V.horizontal(Q.rotateVector(rotation, UP)));
  if (V.dot(out!, across) <= 0 || V.dot(back!, across) >= 0)
    return refuse("reference", "between", "two upright surfaces whose +Y point at each other", "The surfaces do not face each other.");
  const normal: IAutoMovieVector3 = V.normalize(V.subtract(V.normalize(out!), V.normalize(back!)));

  const { shoulderHalfWidth, upperArmRadius, chestBreadth, chestDepth }: NonNullable<ITravelRequest["lengths"]> = lengths ?? {};
  if (shoulderHalfWidth === undefined || upperArmRadius === undefined || chestBreadth === undefined || chestDepth === undefined)
    return refuse("reference", "between", "a body with a measured chest, shoulders and arms", "The breadth of the body is unknown.");
  const width: number = V.dot(across, normal);
  const { turn, across: half, along } = turnThroughGap(width, { shoulderHalfWidth, upperArmRadius, chestBreadth, chestDepth });
  const spare: number = width / 2 - half;
  if (spare < 0) return refuse("range", width, `a gap of at least ${2 * half} m`,
    `The turned body is ${-2 * spare} m wider than the gap.`);
  return { success: true, value: { middle: V.scale(V.add(first!.position, second!.position), 0.5),
    axis: V.cross(normal, UP), turn, along, half: width / 2, spare, ...(between.lead && { lead: between.lead }) } };
}

function placed(frame: IAutoMovieMotionFrameTarget): IAutoMovieRigidTransform | undefined {
  return frame.type === "world" ? frame.transform : undefined;
}
