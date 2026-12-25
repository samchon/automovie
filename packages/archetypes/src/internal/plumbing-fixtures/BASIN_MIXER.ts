/**
 * How the lever of a basin's mixer moves where its author states nothing, degrees:
 * its turn to either side of the middle and its estimated lift from closed to full flow.
 *
 * @reference GROHE Eurosmart basin mixer 23993003, technical guide, p. 1,
 *   https://digitalassets.reecegroup.com.au/m/17e34382c958ae5c/original/Technical-Guide-GROHE-Eurosmart-New-Basin-Mixer-Chrome-Plated-5-Star.pdf:
 *   the 50 degrees drawn on each side in plan.
 */
export const BASIN_MIXER = { leverTurn: 50, leverLift: 39 } as const;
