import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import { AutoMovieHumanTonguePose } from "../../skeleton/pose/AutoMovieHumanTonguePose";
import { HUMAN_CAPTURE_TONGUE_POSES } from "./HUMAN_CAPTURE_TONGUE_POSES";
import type { IHumanCaptureAction } from "./IHumanCaptureAction";

/** Expose each signed tongue control through the same open jaw and helper bindings. */
export function listHumanCaptureTongueActions(
  prepared: Pick<IAutoMovieHumanPreparedSkin, "skeleton" | "tongueMotions">,
): IHumanCaptureAction[] {
  const tongue: ReturnType<typeof AutoMovieHumanTonguePose.prepare> =
    AutoMovieHumanTonguePose.prepare(prepared);
  const skeleton: string = prepared.skeleton.id;
  return HUMAN_CAPTURE_TONGUE_POSES.map(
    (entry: (typeof HUMAN_CAPTURE_TONGUE_POSES)[number]): IHumanCaptureAction => ({
      name: `tongue ${entry.name}`,
      tongue: entry.tongue,
      sample: {
        pose: {
          skeleton,
          root: null,
          joints: [],
          helpers: tongue(entry.tongue),
        },
        expression: {
          preset: "neutral",
          intensity: 1,
          blendshapes: [{ channel: "jawOpen", weight: 0.8 }],
        },
      },
    }),
  );
}
