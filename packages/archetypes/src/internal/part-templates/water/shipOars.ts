import type { AutoMovieArchetypeScenicShip } from "../../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { benchStations } from "../../watercraft-geometry/benchStations";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { memberGroup } from "../mechanism/memberGroup";
import { vehicleCopies } from "../vehicleCopies";
import { boxSolid } from "../mechanism/boxSolid";
import { facing } from "../mechanism/facing";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { seatContact } from "../mechanism/seatContact";
import { times } from "../mechanism/times";
import type { IShipOutfit } from "./IShipOutfit";
import type { ShipSize } from "./ShipSize";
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
  { benchSupport }: AutoMovieArchetypeScenicShip.IBuild,
): IShipOutfit & Readonly<{ stands: readonly PartMeasure[] }> {
  const { freeboard, benchHeight, benchWidth, benchDepth, benchBoard } = size;
  const edge: PartMeasure = minus(times(0.5, size.beam), size.railRadius);
  // A bench stands before the middle of its oar's handle.
  const seat: PartMeasure = minus(edge, minus(size.oarInboard, times(0.5, size.gripLength)));
  const top: PartMeasure = plus(freeboard, benchHeight);
  const pedestal: PartMeasure = minus(benchHeight, benchBoard);
  const z = benchStations<string>(size.benchFirst, size.benchPitch);
  const bench = "{bench}";
  const front = (z: PartMeasure): PartMeasure => minus(z, times(0.5, benchDepth));
  const lockAt = (z: PartMeasure): PartMeasure => minus(front(z), size.lockAft);

  const height: PartMeasure = plus(freeboard, size.lock);
  const names = (side: AutoMovieArchetypeScenicShip.Side, bench: string) => ({
    sweep: `oarSweep-${side}-${bench}`,
    dip: `oarDip-${side}-${bench}`,
    feather: `oarFeather-${side}-${bench}`,
    grip: `oar-${side}-${bench}`,
    tip: `oarTip-${side}-${bench}`,
  });

  const solids: Record<string, IPartSolid> = {};
  const sites: Record<string, IPartContact> = {};
  const members: Record<string, IPartMember> = {};
  const positions: Record<string, PartPoint> = {};
  for (const [side, sign] of [["port", 1], ["starboard", -1]] as const) {
    const x = times(sign, seat);
    positions[`${side}Bench`] = [x, minus(top, times(0.5, benchBoard)), z];
    positions[`${side}BenchSupport`] = [x, plus(freeboard, times(0.5, pedestal)), z];
    solids[`${side}Bench`] = boxSolid("oak", [benchWidth, benchBoard, benchDepth], [0, 0, 0], {
      ...BY_VOLUME,
      copies: {},
    });
    solids[`${side}BenchSupport`] = boxSolid(
      "oak",
      [times(benchSupport.width, benchWidth), pedestal, times(benchSupport.depth, benchDepth)],
      [0, 0, 0],
      { ...BY_VOLUME, copies: {} },
    );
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
        rest: size.oarRest,
        dip: [0, size.oarLift],
        material: "spruce",
        ...BY_VOLUME,
      }),
    );
  }
  const port = { ...names("port", bench), seat: `rower-port-${bench}` };
  const starboard = { ...names("starboard", bench), seat: `rower-starboard-${bench}` };
  const pairs = (Object.keys(port) as (keyof typeof port)[]).map(
    (key): readonly [string, string] => [port[key], starboard[key]],
  );
  const count = { name: "benches", value: benches, least: 1, reason: "Rowers sit on a bench." };
  const posts = (key: string, along: PartMeasure) => vehicleCopies(key, {
    starboardPost: [times(-1, edge), freeboard, along],
    portPost: [edge, freeboard, along],
  });
  return {
    solids,
    sites: {},
    members: {},
    pairs: [],
    stands: [times(-0.5, size.straight)],
    groups: [
      { index: "bench", count, each: vehicleCopies(bench, positions) },
      { index: "bench", count, each: memberGroup({ members: { body: { sites }, ...members }, pairs }) },
      {
        index: "bench", count,
        each: posts("{bench.next}", plus(lockAt(z), times(0.5, size.benchPitch))),
      },
      { index: "end", count, first: 1, atLast: posts("{end.next}", times(0.5, size.straight)) },
    ],
  };
}
