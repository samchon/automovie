import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { readHumanBone } from "../../body-kinematics/readHumanBone";
import { prepareReadHumanFrame } from "../../frame-composition/prepareReadHumanFrame";
import { TIDAL } from "../../performance-breath/prepare-breath/TIDAL";
import type { ReadStationaryHumanDisplay as ReadDisplay } from "../ReadStationaryHumanDisplay";

/**
 * Certify a closed film window of settled authored display and bind its bone
 * read. A provisional placement or motion of a requested frame has no reader.
 * The reader resolves one composed pose before any separately baked simulation.
 */
export function prepareStationaryHumanDisplay(
  person: IAutoMovieMotionHumanSegment.IPerson,
  requested?: readonly AutoMovieHumanoidBone[],
): (
  window: IAutoMovieMotionHumanActionPlan.IDisplayedInterval,
) => ReadDisplay | undefined {
  const frame: ReturnType<typeof prepareReadHumanFrame> =
    prepareReadHumanFrame(person);
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    person.performer.body,
    requested,
  );
  // Living idle rotates only the tidal joints. A planted foot's frame
  // depends on its leg and pelvis, while a head inherits the spine's sway.
  const affected: boolean = requested === undefined || requested.some(
    (bone: AutoMovieHumanoidBone): boolean => {
      let link: AutoMovieHumanoidBone | null = bone;
      while (link !== null) {
        if (
          TIDAL.some(([joint]: (typeof TIDAL)[number]): boolean => joint === link)
        )
          return true;
        link = readHumanBone(person.performer.body, link)?.parent ?? null;
      }
      return false;
    },
  );
  return ({ start, end }): ReadDisplay | undefined => {
    const { entered, ready }: IAutoMovieMotionHumanSegment.IPerson = person;
    if (entered === undefined || ready !== undefined || start > end ||
        (affected && person.idle?.moves(start, end) === true))
      return undefined;
    const last: number = person.segments.at(-1)?.end ?? Infinity;
    const from: number = Math.min(start, last);
    const to: number = Math.min(end, last);
    const segment: IAutoMovieMotionHumanSegment | undefined = entered(from);
    // Placement changes only forward on this clock. The closing second's
    // representative is the beginning of its continuous hold, so it must
    // already be showing when the requested window starts.
    if (
      segment !== entered(to) ||
      (segment !== undefined && segment.composed.representative(to) > from)
    )
      return undefined;
    return (): IAutoMovieResolvedBones => bones(frame(to).pose);
  };
}
