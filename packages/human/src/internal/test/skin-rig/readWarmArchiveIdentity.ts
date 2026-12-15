import { humanCaptureSkinSpec } from "../../../executable/humanCaptureSkinSpec";
import { AutoMovieHumanPreparedSkin } from "../../../skeleton/skin/AutoMovieHumanPreparedSkin";

interface IWarmArchiveIdentity {
  version: number;
  canonicalIdentity: string;
}

/** Match the capture host's serialized preparation without building the skin. */
export function readWarmArchiveIdentity(
  revision: string,
  pose: string,
): IWarmArchiveIdentity {
  const wire: AutoMovieHumanPreparedSkin.IPrepareSpec = JSON.parse(
    JSON.stringify(humanCaptureSkinSpec(revision, pose)),
  );
  return {
    canonicalIdentity: AutoMovieHumanPreparedSkin.specIdentity(wire),
    version: AutoMovieHumanPreparedSkin.version,
  };
}
