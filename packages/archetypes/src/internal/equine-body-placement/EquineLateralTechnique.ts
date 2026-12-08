import type { IEquineLateralPirouette } from "./IEquineLateralPirouette";
import type { IEquineLateralShoulderIn } from "./IEquineLateralShoulderIn";
import type { IEquineLateralTwoTrack } from "./IEquineLateralTwoTrack";

/** A lateral figure on one trajectory leg. */
export type EquineLateralTechnique = IEquineLateralShoulderIn | IEquineLateralTwoTrack | IEquineLateralPirouette;
