import { IAutoMovieMotion, IAutoMovieKeyframe } from "@automovie/interface";

export function retargetMotion(
  motion: IAutoMovieMotion,
  targetSkeleton: string,
  rootScale: number,
  id: string | undefined,
): IAutoMovieMotion {
  return {
    ...motion,
    id: id ?? `${motion.id}:to:${targetSkeleton}`,
    skeleton: targetSkeleton,
    keyframes: motion.keyframes.map(
      (kf: IAutoMovieKeyframe): IAutoMovieKeyframe => ({
        ...kf,
        pose: {
          ...kf.pose,
          skeleton: targetSkeleton,
          root:
            kf.pose.root === null
              ? null
              : {
                  ...kf.pose.root,
                  translation: {
                    x: kf.pose.root.translation.x * rootScale,
                    y: kf.pose.root.translation.y * rootScale,
                    z: kf.pose.root.translation.z * rootScale,
                  },
                },
        },
      }),
    ),
  };
}
