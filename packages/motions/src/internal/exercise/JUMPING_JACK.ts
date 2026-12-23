import type { IAutoMovieMotionHumanPose } from "@automovie/interface";

import { bothArms } from "./shapes/bothArms";
import { bothKnees } from "./shapes/bothKnees";

type Shape = IAutoMovieMotionHumanPose.IBodyShape;

/** The arms thrown up and out over the head as the feet fly apart. */
const THROWN = bothArms({ flexion: 0, abduction: 150 }, 15);

/** The arms beside the thighs as the feet come together. */
const CLOSED = bothArms({ flexion: 0, abduction: 20 }, 10);

/** The jumping jack: nearly straight in the air, bent to give and to drive on the floor. */
export const JUMPING_JACK = {
  together: { pitch: 0, joints: { ...bothKnees(6), ...CLOSED } },
  dip: { pitch: 5, joints: { ...bothKnees(60), ...CLOSED } },
  apart: { pitch: 0, joints: { ...bothKnees(6), ...THROWN } },
  apartDip: { pitch: 5, joints: { ...bothKnees(60), ...THROWN } },
} as const satisfies Readonly<Record<string, Shape>>;
