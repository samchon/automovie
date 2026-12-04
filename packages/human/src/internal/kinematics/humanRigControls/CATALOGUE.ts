import { AutoMovieHumanPoseChannels } from "../../../skeleton/AutoMovieHumanPoseChannels";

import type { CompiledChannel } from "./CompiledChannel";

/*
 * Immutable schema work shared by admission, bounds, chain selection and blending.
 */
export const CATALOGUE: readonly CompiledChannel[] =
  AutoMovieHumanPoseChannels.flatMap(
    (row: (typeof AutoMovieHumanPoseChannels)[number]): CompiledChannel[] => {
      const sides: readonly string[] = row[0].includes("<side>")
        ? ["left", "right"]
        : [""];
      return sides.map((side: string): CompiledChannel => {
        const path: string = row[0].replace("<side>", side);
        return {
          path,
          bone: row[1].replace("<side>", side),
          parts: path.split("."),
          minimum: row[4],
          maximum: row[5],
        };
      });
    },
  );
