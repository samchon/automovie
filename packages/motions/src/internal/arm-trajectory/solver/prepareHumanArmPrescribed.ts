import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { ISite as IHumanArmTrajectoryModelSite } from "../human-arm-trajectory-model/ISite";

/**
 * Whether every arm's site at a frame prescribes the hand's pose: a site with
 * its asked attitude, on nothing that moves with another arm.
 *
 * Parameter c: The action's geometry on the trajectory's frame grid.
 * Returns: The reader, at a frame of that grid; false past its ends.
 */
export function prepareHumanArmPrescribed(
  c: Pick<IHumanArmTrajectoryModelContext, "n" | "sites">,
): (g: number) => boolean {
  const holds: boolean[] = Array.from(
    { length: c.n },
    (_: unknown, g: number): boolean =>
      c.sites.every(
        (
          sites: readonly (IHumanArmTrajectoryModelSite | undefined)[],
        ): boolean => {
          const site: IHumanArmTrajectoryModelSite | undefined = sites[g];
          return (
            site !== undefined &&
            site.rotation !== undefined &&
            site.on === undefined
          );
        },
      ),
  );
  return (g: number): boolean => holds[g] === true;
}
