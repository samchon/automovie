import type {
  IAutoMovieConstraintValidation,
  IAutoMovieLowerPlantingInstallation,
  IAutoMoviePlantingArrangement,
  IAutoMoviePlantingFrame,
  IAutoMoviePlantingState,
} from "@automovie/interface";

import { arrangePlantingCluster } from "../planting-arrangement/arrangePlantingCluster";
import { growPlant } from "../planting-growth/growPlant";
import { arrangesPlanting } from "../planting-validation/arrangesPlanting";
import { growsPlanting } from "../planting-validation/growsPlanting";
import { validatePlantingCluster } from "../planting-validation/validatePlantingCluster";
import { validatePlantingDomain } from "../planting-validation/validatePlantingDomain";

/**
 * Join one typed installation, cluster and recipe into a derived plant and
 * arrangement with an explicit analysis.
 *
 * A recipe or a cluster that cannot be used gives `null` for its own part alone,
 * and the analysis tells why.
 */
export function lowerPlantingInstallation(
  props: IAutoMovieLowerPlantingInstallation.IProps,
): IAutoMoviePlantingFrame {
  const { installation, cluster, domain }: typeof props = props;
  /** The frame of what was derived, with what kept the rest from it. */
  function frame(
    plant: IAutoMoviePlantingState | null,
    arrangement: IAutoMoviePlantingArrangement | null,
    reasons: readonly string[],
  ): IAutoMoviePlantingFrame {
    return {
      installation: installation.id,
      analysis: {
        domain: domain.id,
        kind: "planting",
        status: plant === null && arrangement === null ? "not-run" : "derived",
        reason: reasons.length === 0 ? null : reasons.join("; "),
        unsupported: [],
      },
      plant,
      arrangement,
    };
  }
  // The three records arrive separately, so every pairing is checked rather
  // than trusted: arranging one recipe by another's seed, or reporting one
  // bed's members under another installation's identity, would produce a frame
  // that looks derived and answers for nothing that was authored.
  if (cluster.domain !== domain.id)
    return frame(null, null, [
      `planting cluster "${cluster.id}" grows recipe "${cluster.domain}", not the supplied "${domain.id}"`,
    ]);
  if (installation.cluster !== cluster.id)
    return frame(null, null, [
      `planting installation "${installation.id}" places cluster "${installation.cluster}", not the supplied "${cluster.id}"`,
    ]);
  const recipe: IAutoMovieConstraintValidation = validatePlantingDomain({ domain });
  const group: IAutoMovieConstraintValidation = validatePlantingCluster({ cluster });
  const plant: IAutoMoviePlantingState | null = growsPlanting(recipe) ? growPlant(domain) : null;
  const arrangement: IAutoMoviePlantingArrangement | null = arrangesPlanting(group)
    ? arrangePlantingCluster(cluster)
    : null;
  return frame(plant, arrangement, [
    ...(plant === null
      ? [`planting recipe "${domain.id}" did not validate, so nothing was grown`]
      : []),
    ...(arrangement === null
      ? [`planting cluster "${cluster.id}" did not validate, so nothing was arranged`]
      : arrangement.rejected > 0
        ? [`${arrangement.rejected} of ${cluster.count} members of planting cluster "${cluster.id}" found no place`]
        : []),
  ]);
}
