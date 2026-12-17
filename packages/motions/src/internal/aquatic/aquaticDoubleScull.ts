import { AutoMovieMotionHumanAquaticCrew } from "../../primitives/human/authoring/group/AutoMovieMotionHumanAquaticCrew";
import type { AutoMovieMotionHumanAquatic } from "../../templates/activity/sport/AutoMovieMotionHumanAquatic";

/** Two rowers on one hull stroke, cued by the hull's own drive. */
export function aquaticDoubleScull<Instant extends string>(
  props: AutoMovieMotionHumanAquatic.IDoubleScullProps<Instant>,
): AutoMovieMotionHumanAquatic.IDoubleScull<Instant> {
  const { hull, stroke }:
    AutoMovieMotionHumanAquatic.IDoubleScullProps<Instant> = props;
  return {
    crew: AutoMovieMotionHumanAquaticCrew.prepareScull(props),
    cues: [
      { label: "catch", of: hull, event: "catch", index: stroke },
      { label: "extraction", of: hull, event: "extraction", index: stroke },
      { label: "nextCatch", of: hull, event: "catch", index: stroke + 1 },
    ],
  };
}
