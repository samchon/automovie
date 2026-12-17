import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanAquaticCrew,
} from "@automovie/interface";

import { SCULL_CATCH_LEAN } from "./SCULL_CATCH_LEAN";
import { SCULL_FINISH_LEAN } from "./SCULL_FINISH_LEAN";

/** One rower on a moving seat, both stretchers and both handles of the hull. */
export function aquaticCrewRower<Instant extends string>(
  { hull, start, extraction, end }: IAutoMovieMotionHumanAquaticCrew.IProps<Instant>,
  station: IAutoMovieMotionHumanAquaticCrew.IStation,
): IAutoMovieMotionHumanAquaticCrew.IRower<Instant> {
  const on = (site: string): IAutoMovieMotionFrameTargetSite => ({
    type: "site", entity: hull, site,
  });
  return {
    performer: station.performer,
    base: {
      type: "ride",
      props: {
        site: on(station.seat),
        posture: "seat",
        feet: { left: on(station.leftFoot), right: on(station.rightFoot) },
      },
    },
    trunk: [
      {
        type: "trunkLean",
        props: {
          toward: { type: "heading", azimuth: 0 },
          angle: SCULL_CATCH_LEAN,
          start, end: extraction,
          rise: 0, fall: { start, end: extraction },
        },
      },
      {
        type: "trunkLean",
        props: {
          toward: { type: "heading", azimuth: 180 },
          angle: SCULL_FINISH_LEAN,
          start, end,
          rise: { start, end: extraction }, fall: { start: extraction, end },
        },
      },
      {
        type: "trunkLean",
        props: {
          toward: { type: "heading", azimuth: 0 },
          angle: SCULL_CATCH_LEAN,
          start: extraction, end,
          rise: { start: extraction, end }, fall: 0,
        },
      },
    ],
    grips: [
      { type: "gripOn", props: { target: on(station.leftGrip), side: "left", time: start } },
      { type: "gripOn", props: { target: on(station.rightGrip), side: "right", time: start } },
    ],
  };
}
