import type { IHumanArmTrajectoryLinksLink } from "./IHumanArmTrajectoryLinksLink";

/**
 * Placed links by waypoint for one arm in one trajectory evaluation.
 * A new iterate needs new centres, radii and lazy solids.
 */
export type HumanArmLinkStations = (IHumanArmTrajectoryLinksLink[] | undefined)[];
