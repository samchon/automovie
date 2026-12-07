import type { IEquineLateralShoulderIn } from "./IEquineLateralShoulderIn";
import type { IEquineLateralTwoTrack } from "./IEquineLateralTwoTrack";
import type { IEquineLateralPirouette } from "./IEquineLateralPirouette";

/** A lateral figure on one trajectory leg. */
export type EquineLateralTechnique = IEquineLateralShoulderIn | IEquineLateralTwoTrack | IEquineLateralPirouette;
