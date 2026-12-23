import type { IAutoMovieMotionTravelBand } from "./IAutoMovieMotionTravelBand";
import type { IAutoMovieMotionTravelChainWave } from "./IAutoMovieMotionTravelChainWave";
import type { IAutoMovieMotionTravelHeld } from "./IAutoMovieMotionTravelHeld";
import type { IAutoMovieMotionTravelIndexed } from "./IAutoMovieMotionTravelIndexed";
import type { IAutoMovieMotionTravelLever } from "./IAutoMovieMotionTravelLever";
import type { IAutoMovieMotionTravelPlanted } from "./IAutoMovieMotionTravelPlanted";
import type { IAutoMovieMotionTravelRate } from "./IAutoMovieMotionTravelRate";
import type { IAutoMovieMotionTravelRecoil } from "./IAutoMovieMotionTravelRecoil";
import type { IAutoMovieMotionTravelRoll } from "./IAutoMovieMotionTravelRoll";
import type { IAutoMovieMotionTravelRotors } from "./IAutoMovieMotionTravelRotors";
import type { IAutoMovieMotionTravelStride } from "./IAutoMovieMotionTravelStride";
import type { IAutoMovieMotionTravelSway } from "./IAutoMovieMotionTravelSway";
import type { IAutoMovieMotionTravelSwing } from "./IAutoMovieMotionTravelSwing";
import type { IAutoMovieMotionTravelTrack } from "./IAutoMovieMotionTravelTrack";
import type { IAutoMovieMotionTravelTrail } from "./IAutoMovieMotionTravelTrail";
import type { IAutoMovieMotionTravelWave } from "./IAutoMovieMotionTravelWave";
import type { IAutoMovieMotionTravelWings } from "./IAutoMovieMotionTravelWings";

/**
 * What drives one or more joints of a moving entity.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export type IAutoMovieMotionTravel =
  | IAutoMovieMotionTravelBand
  | IAutoMovieMotionTravelChainWave
  | IAutoMovieMotionTravelHeld
  | IAutoMovieMotionTravelIndexed
  | IAutoMovieMotionTravelLever
  | IAutoMovieMotionTravelPlanted
  | IAutoMovieMotionTravelRate
  | IAutoMovieMotionTravelRecoil
  | IAutoMovieMotionTravelRoll
  | IAutoMovieMotionTravelRotors
  | IAutoMovieMotionTravelStride
  | IAutoMovieMotionTravelSway
  | IAutoMovieMotionTravelSwing
  | IAutoMovieMotionTravelTrack
  | IAutoMovieMotionTravelTrail
  | IAutoMovieMotionTravelWave
  | IAutoMovieMotionTravelWings;
