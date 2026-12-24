import * as motions from "@automovie/motions";

import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import type { IScene } from "./structures/IScene";
import { sceneTrajectoryBuilder } from "./sceneTrajectoryBuilder";

/**
 * Name the motions of things that the package exports and no scene plays.
 *
 * Both sides are read, the exports of `@automovie/motions` and the compositions, so
 * a motion added to the package appears here until a scene uses it. An act of a person
 * is listed with the motion inventory instead.
 *
 * @param scenes The scenes to read.
 * @returns The expressions, such as `AutoMovieMotionProp.drag`, in the order of the package.
 */
export function unstagedMotions(scenes: readonly IScene[]): string[] {
  const staged: Set<string> = new Set();
  for (const { composition } of scenes) if (composition !== null) addStaged(composition, staged);
  return Object.entries(motions)
    .filter(([owner]) =>
      owner.startsWith("AutoMovieMotion") && !owner.startsWith("AutoMovieMotionHuman") &&
      // The verdicts judge a motion and make none.
      owner !== "AutoMovieMotionEntityVerdicts")
    .flatMap(([owner, members]) => Object.entries(members)
      .filter(([, value]) => typeof value === "function")
      .map(([member]): string => `${owner}.${member}`))
    .filter((name) => !staged.has(name));
}

/** Add the motions of things that a composition plays, stated by name or by the field that plays them. */
function addStaged(composition: IPlaygroundComposition, staged: Set<string>): void {
  const motion: IPlaygroundComposition.IEntityMotion | undefined = composition.entityMotion;
  for (const { name } of [...(motion?.movements ?? []), ...(motion?.fractures ?? []), ...(motion?.water ?? [])])
    staged.add(name);
  if (motion?.cloth !== undefined) staged.add(motion.cloth.name);
  if (composition.garments !== undefined) staged.add("AutoMovieMotionGarmentPose.follow");
  for (const object of composition.objects ?? []) {
    if (object.trajectory !== undefined) {
      const driver = sceneTrajectoryBuilder(object);
      if (driver.success) staged.add(driver.value);
    }
    if (object.sheath !== undefined) staged.add("AutoMovieMotionProp.sheathe");
    if (object.worn !== undefined && "hip" in object.worn && object.worn.hip !== undefined)
      staged.add("AutoMovieMotionProp.hang");
    if (object.worn !== undefined && !("bone" in object.worn) && !("hip" in object.worn))
      staged.add("AutoMovieMotionProp.wear");
  }
}
