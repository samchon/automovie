import type { AutoMovieArchetypeScenicShip as ScenicShip } from "../../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { boxSolid } from "../mechanism/boxSolid";
import { facing } from "../mechanism/facing";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { seatContact } from "../mechanism/seatContact";
import { times } from "../mechanism/times";
import type { IShipOutfit } from "./IShipOutfit";
import type { ShipSize } from "./ShipSize";
import { oarAngle } from "./oarAngle";
import { oarMembers } from "./oarMembers";

/**
 * The benches along both sides of a rowed ship, whose rowers face aft, and before each an oar in a
 * lock on the edge of the deck.
 *
 * @param benches How many benches stand along each side, the aft half of them astern of the gate.
 * @returns Its outfit, and where the posts of the rail stand clear of the oars.
 */
export function shipOars(
  benches: number,
  size: ShipSize,
  { benchSupport }: ScenicShip.IBuild,
): IShipOutfit & Readonly<{ stands: readonly PartMeasure[] }> {
  const { freeboard, benchHeight, benchWidth, benchDepth, benchBoard } = size;
  const edge: PartMeasure = minus(times(0.5, size.beam), size.railRadius);
  // A bench stands before the middle of its oar's handle.
  const seat: PartMeasure = minus(edge, minus(size.oarInboard, times(0.5, size.gripLength)));
  const top: PartMeasure = plus(freeboard, benchHeight);
  const pedestal: PartMeasure = minus(benchHeight, benchBoard);
  const astern: number = Math.floor(benches / 2);
  const places: readonly PartMeasure[] = Array.from({ length: benches }, (_, bench) => {
    const beyond: number = bench < astern ? astern - 1 - bench : bench - astern;
    return times(bench < astern ? -1 : 1, plus(size.benchFirst, times(beyond, size.benchPitch)));
  });
  const front = (z: PartMeasure): PartMeasure => minus(z, times(0.5, benchDepth));
  const lockAt = (z: PartMeasure): PartMeasure => minus(front(z), size.lockAft);

  const height: PartMeasure = plus(freeboard, size.lock);
  const half: PartMeasure = times(0.5, size.bladeWidth);
  const outboard: PartMeasure = minus(size.oarLength, size.oarInboard);
  // The upper corner of the blade by the loom lies in the water's surface.
  const rest: PartMeasure = oarAngle(minus(outboard, size.bladeLength), half, height);
  const lift: PartMeasure = minus(
    rest,
    oarAngle(outboard, times(-1, half), minus(height, size.bladeClear)),
  );
  const names = (side: ScenicShip.Side, bench: number) => ({
    sweep: `oarSweep-${side}-${bench}`,
    dip: `oarDip-${side}-${bench}`,
    feather: `oarFeather-${side}-${bench}`,
    grip: `oar-${side}-${bench}`,
    tip: `oarTip-${side}-${bench}`,
  });

  const solids: Record<string, IPartSolid> = {};
  const sites: Record<string, IPartContact> = {};
  const members: Record<string, IPartMember> = {};
  for (const [side, sign] of [["port", 1], ["starboard", -1]] as const) {
    const x: PartMeasure = times(sign, seat);
    const rows = (y: PartMeasure): Readonly<Record<string, PartPoint>> =>
      Object.fromEntries(places.map((z, bench): [string, PartPoint] => [`${bench}`, [x, y, z]]));
    solids[`${side}Bench`] = boxSolid("oak", [benchWidth, benchBoard, benchDepth], [0, 0, 0], {
      ...BY_VOLUME,
      copies: rows(minus(top, times(0.5, benchBoard))),
    });
    solids[`${side}BenchSupport`] = boxSolid(
      "oak",
      [times(benchSupport.width, benchWidth), pedestal, times(benchSupport.depth, benchDepth)],
      [0, 0, 0],
      { ...BY_VOLUME, copies: rows(plus(freeboard, times(0.5, pedestal))) },
    );
    places.forEach((z, bench) => {
      sites[`rower-${side}-${bench}`] = seatContact(
        [benchWidth, benchDepth],
        [x, top, front(z)],
        facing("+y", "-x"),
      );
      Object.assign(
        members,
        oarMembers({
          names: names(side, bench),
          side: sign,
          pivot: [times(sign, edge), height, lockAt(z)],
          size,
          lock: { bar: size.lockBar, shank: size.lockShank, rise: size.lock, closed: false },
          rest,
          // It lifts until the blade's lower outer corner stands clear.
          dip: [0, lift],
          material: "spruce",
          ...BY_VOLUME,
        }),
      );
    });
  }
  return {
    solids,
    sites,
    members,
    pairs: places.flatMap((_, bench) => {
      const port = { ...names("port", bench), seat: `rower-port-${bench}` };
      const starboard = { ...names("starboard", bench), seat: `rower-starboard-${bench}` };
      return (Object.keys(port) as (keyof typeof port)[]).map(
        (key): readonly [string, string] => [port[key], starboard[key]],
      );
    }),
    stands: [
      times(-0.5, size.straight),
      // Half a bench's step ahead of every lock.
      ...places.map((z) => plus(lockAt(z), times(0.5, size.benchPitch))),
      times(0.5, size.straight),
    ],
  };
}
