import type { IAutoMovieHumanBindBone, IAutoMovieHumanBonePlacement, IAutoMovieHumanCanonicalBody, IAutoMovieHumanSkeleton, IAutoMoviePose } from "@automovie/interface";

import { prepareDisplay } from "./prepareDisplay";

export function display(
  body: IAutoMovieHumanCanonicalBody.IBody,
  pose?: IAutoMoviePose,
): Pick<IAutoMovieHumanSkeleton.IOutput, "bones" | "posed" | "compression"> {
  const prepared: IAutoMovieHumanCanonicalBody.IDisplay =
    prepareDisplay(body);
  const posed: IAutoMovieHumanBonePlacement[] =
    pose === undefined
      ? prepared.bones.map(
          (b: IAutoMovieHumanBindBone): IAutoMovieHumanBonePlacement => ({
            bone: b.bone,
            position: [...b.position],
            rotation: [0, 0, 0, 1],
          }),
        )
      : prepared.posed(pose);
  return {
    bones: prepared.bones,
    posed,
    ...(pose?.compression === undefined
      ? {}
      : { compression: pose.compression }),
  };
}
