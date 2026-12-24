import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieJointPose as Joint,
} from "@automovie/interface";

import type { rollEnvelope } from "./rollEnvelope";

export interface ITumbleClock {
  readonly entry: Frame;
  readonly exit: Frame;
  readonly turns: number;
  readonly folded: Frame["position"];
  readonly joints: readonly Joint[];
  readonly envelope: ReturnType<typeof rollEnvelope>;
}
