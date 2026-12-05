import { AutoMovieHumanPoseChannels } from "../../joint/pose-channels/AutoMovieHumanPoseChannels";

import type { HumanRigControlsCompiledChannel } from "./HumanRigControlsCompiledChannel";

/**
 * Immutable schema work shared by admission, bounds, chain selection and blending.
 */
export const HUMAN_RIG_CONTROLS_CATALOGUE: readonly HumanRigControlsCompiledChannel[] =
  AutoMovieHumanPoseChannels.flatMap(
    (row: (typeof AutoMovieHumanPoseChannels)[number]): HumanRigControlsCompiledChannel[] => {
      const sides: readonly string[] = row[0].includes("<side>")
        ? ["left", "right"]
        : [""];
      return sides.map((side: string): HumanRigControlsCompiledChannel => {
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
