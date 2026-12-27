import type {
  IAutoMovieRig,
  IAutoMovieRigCouplingSum,
} from "@automovie/interface";

import type { IHumanChannelMotion } from "../skin-rig/IHumanChannelMotion";

/**
 * Read from the rig of a skin how the channels of the face turn one eye and its lids.
 *
 * Each follower states what it takes as a sum whose first term is itself by the factor -1
 * (`stateSkinFollowers`), so the factor of a channel there is its turn at full weight.
 */
export function readHumanLidChannels(
  side: "left" | "right",
  { channels = [], couplings = [] }: Pick<IAutoMovieRig, "channels" | "couplings">,
): readonly IHumanChannelMotion[] {
  const names: ReadonlySet<string> = new Set(channels.map(({ id }) => id));
  const moved: ReadonlySet<string> = new Set([
    `${side}Eye`,
    `${side}UpperLid`,
    `${side}LowerLid`,
  ]);
  return couplings
    .filter((one): one is IAutoMovieRigCouplingSum => one.type === "sum")
    .flatMap((
      { terms: [follower, ...given] },
    ): readonly IHumanChannelMotion[] => {
      if (
        !follower || !moved.has(follower.coordinate.of) || follower.factor !== -1
      )
        return [];
      const { of: joint, axis } = follower.coordinate;
      return given
        // A term times another channel is what the first one gives way before that one.
        .filter(({ coordinate, times }) => names.has(coordinate.of) && times === undefined)
        .map(({ coordinate, factor }) => ({
          channel: coordinate.of,
          joint,
          flexion: axis === "flexion" ? factor : 0,
          abduction: axis === "abduction" ? factor : 0,
          twist: axis === "twist" ? factor : 0,
        }));
    });
}
