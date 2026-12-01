import type {
  AutoMovieHumanoidBone,
  IAutoMovieContactMask,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Classify each resolved effector sample as stance when its model-frame Y is at
 * or below sampled ground plus nonnegative tolerance. Missing effectors are
 * false; callback exceptions propagate.
 */
export function contactMaskMotionPlanting(props: IAutoMovieContactMask.IProps): boolean[] {
  if (props.tolerance < 0)
    throw new Error("contact tolerance must be non-negative");
  return props.resolved.map(
    (map: ReadonlyMap<AutoMovieHumanoidBone, IPoint>): boolean => {
      const p: IAutoMovieVector3 | undefined = map.get(
        props.effector,
      )?.worldPosition;
      if (p === undefined) return false;
      const height: number = props.groundAt(p.x, p.z);
      return p.y <= height + props.tolerance;
    },
  );
}

/*
 * Contact classification observes position only; full FK frames remain valid
 * inputs.
 */
type IPoint =
  | IAutoMovieResolvedBone
  | Pick<IAutoMovieResolvedBone, "worldPosition">;
