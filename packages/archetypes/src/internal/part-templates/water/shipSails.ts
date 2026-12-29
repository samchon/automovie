import type { AutoMovieArchetypeScenicShip as ScenicShip } from "../../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { builtCount } from "../../authored-measures/builtCount";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { barSolid } from "../mechanism/barSolid";
import { facing } from "../mechanism/facing";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";
import type { IShipOutfit } from "./IShipOutfit";
import type { ShipSize } from "./ShipSize";

/**
 * Where a filled sail is cut across, as shares of its height from the yard down, and how far of
 * its greatest depth the wind carries it there: a parabola.
 */
const CUTS = [
  [0, 0],
  [0.25, 0.75],
  [0.5, 1],
  [0.75, 0.75],
  [1, 0],
] as const;

/**
 * The masts of a ship from aft to fore, each with its yards across its fore side at equal steps and
 * under each yard a sail that keeps the shape in which the wind has filled it.
 *
 * @param masts The author's masts. Absent, those of the build, by the ship's length and beam.
 */
export function shipSails(
  masts: readonly ScenicShip.IMast[] | undefined,
  size: ShipSize,
  build: ScenicShip.IBuild,
): IShipOutfit {
  const { top, taper, span, over, strap } = build.sails;
  const { freeboard, mastRadius, yardRadius, canvas, sailFoot } = size;
  const rig =
    masts ??
    build.masts.map(({ at, height, yards }) => ({
      at: times(at, size.length),
      height: times(height, size.beam),
      yards,
    }));
  const aft = facing("-z");
  const solids: Record<string, IPartSolid> = {};
  const sites: Record<string, IPartContact> = {};
  rig.forEach(({ at, height, yards: stated }, mast) => {
    const yards: number = builtCount(stated, 0);
    solids[`mast${mast}`] = barSolid(
      "spruce",
      [mastRadius, 0],
      [0, freeboard, at],
      [0, plus(freeboard, height), at],
      BY_VOLUME,
    );
    if (yards === 0) return;
    const step: PartMeasure = times(1 / yards, minus(times(top, height), sailFoot));
    // Against the fore side of the mast.
    const z: PartMeasure = plus(at, mastRadius, yardRadius);
    let share = 1;
    for (let tier = 0; tier < yards; tier++) {
      const id = `${mast}-${tier}`;
      const wide: PartMeasure = times(share, size.yardLength);
      const yard: PartMeasure = plus(freeboard, sailFoot, times(tier + 1, step));
      const head: PartMeasure = minus(yard, yardRadius);
      const width: PartMeasure = times(span, wide);
      // Down to `sailFoot`, or over the next yard.
      const drop: PartMeasure = minus(
        step,
        tier === 0 ? yardRadius : plus(times(2, yardRadius), over),
      );
      const half: PartMeasure = times(0.5, width);
      solids[`yard${id}`] = barSolid(
        "spruce",
        [yardRadius, 0],
        [times(-0.5, wide), yard, z],
        [times(0.5, wide), yard, z],
        BY_VOLUME,
      );
      solids[`sail${id}`] = {
        // Woven canvas is taken as the polyester that sailcloth is made of.
        material: "polyester",
        at: [0, 0, 0],
        shape: {
          type: "loft",
          outer: CUTS.map(([down, filled]) => {
            const y: PartMeasure = minus(head, times(down, drop));
            const middle: PartMeasure = plus(z, times(filled, size.sailBelly));
            const back: PartMeasure = minus(middle, times(0.5, canvas));
            const front: PartMeasure = plus(middle, times(0.5, canvas));
            return [
              { x: times(-1, half), y, z: back },
              { x: times(-1, half), y, z: front },
              { x: half, y, z: front },
              { x: half, y, z: back },
            ];
          }),
        },
      };
      const back: PartMeasure = minus(z, times(0.5, canvas));
      const foot: PartMeasure = minus(head, drop, -0.5 * strap);
      const corner: PartMeasure = minus(half, 0.5 * strap);
      sites[`head-${id}`] = padContact([width, strap], [0, minus(head, 0.5 * strap), back], aft);
      sites[`clewPort-${id}`] = padContact([strap, strap], [corner, foot, back], aft);
      sites[`clewStarboard-${id}`] = padContact(
        [strap, strap],
        [times(-1, corner), foot, back],
        aft,
      );
      // Each yard is shorter than the one below it by the taper.
      share *= 1 - taper;
    }
  });
  return {
    solids,
    sites,
    members: {},
    pairs: Object.keys(sites)
      .filter((site) => site.startsWith("clewPort-"))
      .map((site) => [site, site.replace("Port", "Starboard")]),
  };
}
