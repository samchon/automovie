import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
  IAutoMovieModelJointTravel,
  IAutoMovieMotionBranch,
} from "@automovie/interface";

import type { IModelContext } from "../IModelContext";
import type { IModelPartReading } from "../IModelPartReading";
import { readModelPart } from "../readModelPart";

/**
 * A hinge's limb as a beam: the round straight bar it carries, from the hinge
 * along its `+X`, gives the length and both radii, and the hinge its material.
 *
 * The bar must start at the hinge and run along its `+X`, as a sway travel reads
 * a branch from its hinge's rest, so its measures and its place agree. It is
 * declared so: from the hinge's own frame to a reach along its `+X`, so the two
 * agree by construction and no computed distance or angle is compared.
 *
 * @throws {Error} If it is no hinge, carries other than one round straight bar
 *   declared from it along its `+X`, or its material is out of range.
 */
export function measureModelBeam(
  context: IModelContext,
  joint: IAutoMovieModelJointTravel,
): IAutoMovieMotionBranch {
  const { id, kind, carries, beam } = joint;
  if (kind !== "hinge") throw new Error(`a ${kind} bends no limb in the wind`);
  for (const [name, value] of Object.entries(beam!)) {
    const least: boolean = name === "leaves" ? value >= 0 : value > 0;
    if (!(least && value < Infinity))
      throw new Error(`its beam's ${name} is ${value}, out of its range`);
  }
  if (!(beam!.damping < 1))
    throw new Error(`its beam's damping is ${beam!.damping}, not under 1`);
  if (carries.length !== 1)
    throw new Error(`a limb is one bar, and it carries ${carries.length} parts`);
  const bar: IModelPartReading = readModelPart(context, carries[0]!);
  const { radius } = bar.member.form!;
  const shape: IAutoMovieModelElement["shape"] | undefined =
    bar.member.element?.shape;
  if (shape?.type !== "strut" || radius === undefined || bar.solids.length !== 1)
    throw new Error(`"${carries[0]}" is no round straight bar to bend as a limb`);
  // Declared from the hinge's own frame, the bar starts at it and runs along its
  // +X exactly, with no measure of how near two computed places lie.
  if (!fromHinge(shape.from, id, false) || !fromHinge(shape.to, id, true))
    throw new Error(
      `"${carries[0]}" must run from { contact: "${id}" } to { contact: "${id}", reach: { x } }`,
    );
  // The declared reach is the length; the laid bar's run is it rounded.
  return { length: shape.to.reach!.x!, radius, tip: radius, ...beam! };
}

/**
 * Whether an anchor is the hinge's own frame, or with `out` a reach along its
 * `+X` and nothing else.
 */
function fromHinge(
  anchor: IAutoMovieModelAnchor,
  id: string,
  out: boolean,
): boolean {
  const { part, contact, reach, ...rest } = anchor;
  if (part !== null || contact !== id || Object.keys(rest).length !== 0)
    return false;
  if (!out) return reach === undefined;
  return (
    reach !== undefined &&
    (reach.x ?? 0) > 0 &&
    (reach.y ?? 0) === 0 &&
    (reach.z ?? 0) === 0
  );
}
