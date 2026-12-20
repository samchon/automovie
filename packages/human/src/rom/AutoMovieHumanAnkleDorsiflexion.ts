import { AutoMovieGeometryHumanoidRomOperations } from "@automovie/geometry";
const ANKLE_DORSIFLEXION = AutoMovieGeometryHumanoidRomOperations.ANKLE_DORSIFLEXION;

/**
 * Ankle dorsiflexion limits by load condition, in degrees.
 *
 * - `loaded`: a weight-bearing foot, the tibia leaning over it. The mean
 *   maximal weight-bearing lunge of healthy adults (38.8 ± 5.2, Konor et al.
 *   2012, Int J Sports Phys Ther 7(3):279). The foot rows of
 *   `AutoMovieHumanDefaultHumanoidRom` hold it.
 * - `unloaded`: a foot bearing no weight. The passive AAOS norm as relayed, not
 *   checked against a primary source.
 */
export const AutoMovieHumanAnkleDorsiflexion: Readonly<
  Record<"loaded" | "unloaded", number>
> = ANKLE_DORSIFLEXION;
