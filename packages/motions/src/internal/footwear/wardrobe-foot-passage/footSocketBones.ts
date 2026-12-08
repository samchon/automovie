import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

/** Read profile socket bones, including a toe socket on a jointed toe. */
export function footSocketBones(
  body: IAutoMovieMotionHumanActionContext["body"],
  side: AutoMovieHumanSide,
): readonly AutoMovieHumanoidBone[] {
  const name: "Left" | "Right" = side === "left" ? "Left" : "Right";
  const { sockets } = body.surfaces;
  return [
    sockets[`heel${name}`].bone,
    sockets[`ball${name}`].bone,
    sockets[`toe${name}`].bone,
  ];
}
