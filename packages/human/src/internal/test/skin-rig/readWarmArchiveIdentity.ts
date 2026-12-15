import { humanCaptureSkinOptions } from "../../../executable/capture/humanCaptureSkinOptions";
import { f1SpecimenDigest } from "../../../executable/f1SpecimenDigest";
import { serializeHumanMasterLodProfile } from "../../../executable/serializeHumanMasterLodProfile";
import { AutoMovieHumanF1 } from "../../native-body/f1/AutoMovieHumanF1";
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
  const spec: AutoMovieHumanPreparedSkin.IPrepareSpec = {
    revision,
    ...serializeHumanMasterLodProfile(AutoMovieHumanF1.masterLod()),
    ...humanCaptureSkinOptions(pose),
    specimenDigest: f1SpecimenDigest(),
  };
  const wire: AutoMovieHumanPreparedSkin.IPrepareSpec = JSON.parse(
    JSON.stringify(spec),
  );
  return {
    canonicalIdentity: AutoMovieHumanPreparedSkin.specIdentity(wire),
    version: AutoMovieHumanPreparedSkin.version,
  };
}
