import type { IFaceSpeedProps } from "./IFaceSpeedProps";

/**
 * One face's velocity after this step's momentum update.
 *
 * `before`/`after` separate the face in increasing index order, with absent
 * cells replaced by dry ghosts. Walls/solids return zero before arithmetic; a
 * side at or below dryDepth also blocks when its bed-plus-depth elevation is at
 * least the opposite elevation. Otherwise pressure updates the previous
 * velocity before implicit damping. All work is scalar and call-local; finite
 * inputs can still produce non-finite sums or products. The owning replay
 * checks the returned velocity before it writes the face.
 */
export function faceSpeed(props: IFaceSpeedProps): number {
  if (props.blocked) return 0;
  const etaBefore: number = props.bedBefore + props.depthBefore;
  const etaAfter: number = props.bedAfter + props.depthAfter;
  const wetBefore: boolean = props.depthBefore > props.dry;
  const wetAfter: boolean = props.depthAfter > props.dry;
  if (wetBefore === false && etaAfter <= etaBefore) return 0;
  if (wetAfter === false && etaBefore <= etaAfter) return 0;
  return (
    (props.previous -
      (props.dt * props.gravity * (etaAfter - etaBefore)) / props.span) /
    props.damping
  );
}
