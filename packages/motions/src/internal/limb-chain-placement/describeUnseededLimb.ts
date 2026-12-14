import type {
  AutoMovieHumanLimb,
  IAutoMovieSeededChainFit,
} from "@automovie/interface";

/** Report the bend stage that left a key without a playback swivel. */
export function describeUnseededLimb(
  limb: AutoMovieHumanLimb,
  cause: IAutoMovieSeededChainFit["unseeded"],
): string {
  switch (cause) {
    case "chain":
      return `the ${limb} has no usable two-segment chain`;
    case "target":
      return `the ${limb} goal gives no direction from its root`;
    case "alternative":
      return `the ${limb} fit preferred another bend over the hinge and has no verified swivel for playback`;
    case "hinge":
    case undefined:
      return `the ${limb} fit found no hinged swivel at its goal`;
  }
}
