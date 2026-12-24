import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieResult,
} from "@automovie/interface";

import { HUMAN_SKIN_JOINTS } from "../profile-loft/limb/HUMAN_SKIN_JOINTS";
import { humanFinding } from "./humanFinding";

/**
 * Read the places of the joints round which the skin of a person is drawn.
 *
 * @param producer Product that asks for them. The findings name it.
 * @returns Each joint of the bind by its name, in millimetres: left, up and forward.
 */
export function readHumanSkinJoints(
  bind: readonly IAutoMovieHumanSharedSkeleton.ILine[], producer: string,
): IAutoMovieResult<Readonly<Record<string, AutoMovieVector3Tuple>>, ReturnType<typeof humanFinding>, null> {
  const joints: Record<string, AutoMovieVector3Tuple> = {};
  for (const { stations } of bind)
    for (const { position: { x, y, z }, joints: names } of stations)
      for (const name of names) joints[name] = [1000 * x, 1000 * y, 1000 * z];
  const missing: string[] = HUMAN_SKIN_JOINTS.filter((name) => !joints[name]);
  if (missing.length) return {
    success: false, value: null,
    errors: missing.map((name) => humanFinding(producer, "reference", ["bind"],
      "a bind station for every joint of the skin", "Missing bind station.", name)),
  };
  return { success: true, value: joints };
}
