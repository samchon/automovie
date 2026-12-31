import type { AutoMovieArchetypeScenicShip } from "../../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { memberGroup } from "../mechanism/memberGroup";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { barSolid } from "../mechanism/barSolid";
import { facing } from "../mechanism/facing";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { product } from "../mechanism/product";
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
  masts: readonly AutoMovieArchetypeScenicShip.IMast[] | undefined,
  size: ShipSize,
  build: AutoMovieArchetypeScenicShip.IBuild,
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
  const groups = rig.map(({ at, height, yards }, mast) => {
    solids[`mast${mast}`] = barSolid(
      "spruce",
      [mastRadius, 0],
      [0, freeboard, at],
      [0, plus(freeboard, height), at],
      BY_VOLUME,
    );

    const step: PartMeasure = { operator: "/", left: minus(times(top, height), sailFoot), right: yards };
    // Against the fore side of the mast.
    const z: PartMeasure = plus(at, mastRadius, yardRadius);
    const row = (first: boolean) => {
      const tier = { dimension: "{tier}" };
      const share: PartMeasure = { operator: "^", left: minus(1, taper), right: tier };
      const id = `${mast}-{tier}`;
      const solids: Record<string, IPartSolid> = {};
      const sites: Record<string, IPartContact> = {};
      const wide: PartMeasure = product(share, size.yardLength);
      const yard: PartMeasure = plus(freeboard, sailFoot, product(plus(tier, 1), step));
      const head: PartMeasure = minus(yard, yardRadius);
      const width: PartMeasure = times(span, wide);
      // Down to `sailFoot`, or over the next yard.
      const drop: PartMeasure = minus(
        step,
        first ? yardRadius : plus(times(2, yardRadius), over),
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
      const foot: PartMeasure = minus(head, drop, times(-0.5, strap));
      const corner: PartMeasure = minus(half, times(0.5, strap));
      sites[`head-${id}`] = padContact([width, strap], [0, minus(head, times(0.5, strap)), back], aft);
      sites[`clewPort-${id}`] = padContact([strap, strap], [corner, foot, back], aft);
      sites[`clewStarboard-${id}`] = padContact(
        [strap, strap],
        [times(-1, corner), foot, back],
        aft,
      );
      return memberGroup({
        members: { body: { solids, sites } },
        pairs: [[`clewPort-${id}`, `clewStarboard-${id}`]],
      });
    };
    return {
      index: "tier",
      count: { name: `yards${mast}`, value: yards, least: 0, reason: "A mast can stand bare." },
      atFirst: row(true),
      afterFirst: row(false),
    };
  });
  return { solids, sites: {}, members: {}, pairs: [], groups };
}
