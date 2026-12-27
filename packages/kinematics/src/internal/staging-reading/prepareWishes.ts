import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";

/** Index the bodies asked to move, on the first coupling that needs their direction. */
export function prepareWishes(
  { statements }: IAutoMovieResolvedStaging,
): (
  body: number,
) => boolean {
  let wished: Set<number> | undefined;
  return (body) => {
    if (wished === undefined) {
      const found: Set<number> = new Set();
      for (const { statement, coordinates, frames } of statements) {
        if (
          statement.type !== "goal" &&
          statement.type !== "path" &&
          statement.type !== "keys"
        )
          continue;
        const target: number = statement.type === "path"
          ? 1
          : statement.type === "goal" && statement.aim.type === "frame"
            ? 0
            : -1;
        for (const coordinate of coordinates) found.add(coordinate.body);
        frames.forEach((frame, index) => {
          if (index !== target)
            for (const owner of bodiesOfFrame(frame)) found.add(owner);
        });
      }
      wished = found;
    }
    return wished.has(body);
  };
}
