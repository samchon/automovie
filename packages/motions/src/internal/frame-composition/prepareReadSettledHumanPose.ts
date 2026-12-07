import type {
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareReadAuthoredHumanDisplay } from "./prepareReadAuthoredHumanDisplay";

/** Read a settled display, making independent public copies of held poses. */
export function prepareReadSettledHumanPose(
  person: IAutoMovieMotionHumanSegment.IPerson,
): (t: number) => IAutoMoviePose {
  return prepareReadAuthoredHumanDisplay(
    person,
    undefined,
    (pose) => pose,
    (pose) => ({
      ...pose,
      root: pose.root === null
        ? null
        : {
            translation: { ...pose.root.translation },
            rotation: { ...pose.root.rotation },
            scale: { ...pose.root.scale },
          },
      joints: pose.joints.map((joint) => ({ ...joint })),
    }),
  );
}
