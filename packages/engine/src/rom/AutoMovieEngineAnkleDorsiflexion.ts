import { ANKLE_DORSIFLEXION } from "../internal/humanoid-rom/ANKLE_DORSIFLEXION";

/**
 * Ankle dorsiflexion limits by load condition, in degrees.
 *
 * - `loaded`: a weight-bearing foot, the tibia leaning over it. The mean
 *   maximal weight-bearing lunge of healthy adults (38.8 ± 5.2, Konor et al.
 *   2012, Int J Sports Phys Ther 7(3):279). The foot rows of
 *   `AutoMovieEngineDefaultHumanoidRom` hold it.
 * - `unloaded`: a foot bearing no weight. The passive AAOS norm as relayed, not
 *   checked against a primary source.
 */
export const AutoMovieEngineAnkleDorsiflexion: Readonly<
  Record<"loaded" | "unloaded", number>
> = ANKLE_DORSIFLEXION;
