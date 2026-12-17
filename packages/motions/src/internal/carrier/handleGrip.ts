import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPartGripOn,
} from "@automovie/interface";

/** Close one hand on a site of something that keeps its own motion. */
export function handleGrip(
  entity: string,
  site: string,
  side: AutoMovieHumanSide,
  times: Pick<
    IAutoMovieMotionHumanGrip.IOn<string>,
    "start" | "time" | "release" | "back" | "recourse"
  >,
): IAutoMovieMotionHumanPartGripOn<string> {
  return {
    type: "gripOn",
    beneath: true,
    props: {
      target: { type: "site", entity, site },
      side,
      take: false,
      ...times,
    },
  };
}
