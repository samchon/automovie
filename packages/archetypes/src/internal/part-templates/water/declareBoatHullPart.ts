import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBoat } from "../../../models/vehicles/water/AutoMovieArchetypeBoat";
import type { IBoatForm } from "../../watercraft-geometry/IBoatForm";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { memberGroup } from "../mechanism/memberGroup";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { edgeContact } from "../mechanism/edgeContact";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { least } from "../mechanism/least";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { product } from "../mechanism/product";
import { seatContact } from "../mechanism/seatContact";
import { tapering } from "../mechanism/tapering";
import { times } from "../mechanism/times";
import type { IBoatSeat } from "./IBoatSeat";
import { slabAlong } from "./slabAlong";

/**
 * Declare an open hull: upright sides over a flat bottom of the same outline, parallel amidships
 * and straight to both ends, with its rails, floorboards and seats.
 *
 * The sides of a sharp hull rise from the middle to both of its end posts.
 */
export function declareBoatHullPart(
  { stern: end, rowing }: IBoatForm,
  seats: readonly IBoatSeat[],
  size: Readonly<Record<AutoMovieArchetypeBoat.PartDimension, PartMeasure>>,
  drawings: AutoMovieArchetypeBoat.IPartParams["drawings"],
  count: number,
): IAutoMoviePartAssembly {
  const { beam, length, depth, post, plank, rail, ledge, bottomBoard, floorBoard } = size;
  const sharp: boolean = end === "sharp";
  const shell = rowing === "paddles" ? "epoxyGlassFibre" : "pine";
  const keel: PartMeasure = times(-1, size.draft);
  const gunwale: PartMeasure = plus(keel, depth);
  const rise: PartMeasure = sharp ? size.endHeight : depth;
  const tip: PartMeasure = plus(keel, rise);
  const port: PartMeasure = times(0.5, beam);
  const bow: PartMeasure = times(0.5, length);
  const aft: PartMeasure = times(-0.5, length);
  const quarter: PartMeasure = times(0.5, size.parallel);
  const stem: PartMeasure = times(0.5, post);
  const breadth: PartMeasure = sharp ? post : product(size.transomWidth, beam);
  const stern: PartMeasure = times(0.5, breadth);
  // From the stern to the bow: a station, the half-width there and the top of the side.
  const plan: readonly (readonly [PartMeasure, PartMeasure, PartMeasure])[] = [
    [aft, stern, tip],
    [times(-1, quarter), port, gunwale],
    [quarter, port, gunwale],
    [bow, stem, tip],
  ];
  /** Half the width between the inner faces of the sides at a station. */
  const room = (z: PartMeasure): PartMeasure =>
    minus(
      least(
        port,
        least(
          tapering(z, [quarter, port], [bow, stem]),
          tapering(z, [times(-1, quarter), port], [aft, stern]),
        ),
      ),
      times(0.5, plank),
    );
  const heights: Readonly<Record<IBoatForm["rowing"], () => PartMeasure>> = {
    paddles: () => plus(keel, size.seatHeight),
    sweeps: () => minus(gunwale, size.thwartBelow),
    // The lower oarlock sets the height of the rower.
    sculls: () => minus(plus(gunwale, size.lock), size.lockOverSeat),
  };
  const seat: PartMeasure = heights[rowing]();
  const floor: readonly [PartMeasure, PartMeasure] = [
    product(size.floorWidth, beam),
    product(size.floorLength, length),
  ];
  const upright = (thickness: readonly [PartMeasure, PartMeasure], z: PartMeasure) =>
    boxSolid(
      shell,
      [thickness[0], rise, thickness[1]],
      [0, plus(keel, times(0.5, rise)), z],
      BY_VOLUME,
    );
  const solids: Record<string, IPartSolid> = {
    stem: upright([post, post], bow),
    [sharp ? "sternpost" : "transom"]: upright([breadth, sharp ? post : size.transomBoard], aft),
    bottom: slabAlong(
      shell,
      plan.map(([z, half]) => ({
        z,
        x: [times(-1, half), half],
        y: [keel, plus(keel, bottomBoard)],
      })),
    ),
    floor: boxSolid(
      "pine",
      [floor[0], floorBoard, floor[1]],
      [0, plus(keel, bottomBoard, times(0.5, floorBoard)), 0],
      BY_VOLUME,
    ),
  };
  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    solids[`${side}Side`] = slabAlong(
      shell,
      plan.map(([z, half, top]) => ({
        z,
        x: [
          times(sign, minus(half, times(0.5, plank))),
          times(sign, plus(half, times(0.5, plank))),
        ],
        y: [keel, top],
      })),
    );
    // The rail caps the side in three straight runs.
    for (const [run, name] of ["SternRail", "Rail", "BowRail"].entries()) {
      const [from, to] = [plan[run]!, plan[run + 1]!].map(
        ([z, half, top]): PartPoint => [times(sign, half), top, z],
      );
      solids[`${side}${name}`] = barSolid("ash", [times(0.5, rail), 0], from!, to!, BY_VOLUME);
    }
  }
  const sites: Record<string, IPartContact> = {
    inside: padContact(floor, [0, plus(keel, bottomBoard, floorBoard), 0], facing("+y")),
    gunwale: gripContact(size.parallel, times(0.5, rail), [port, gunwale, 0], facing("+y", "+z")),
    bow: edgeContact(ledge, [0, tip, minus(bow, times(0.5, ledge))], facing("+y", "+z")),
    stern: sharp
      ? edgeContact(ledge, [0, tip, plus(aft, times(0.5, ledge))], facing("+y", "+z"))
      : edgeContact(breadth, [0, tip, aft], facing("+y")),
  };
  const boards: Record<string, IPartSolid> = {};
  const contacts: Record<string, IPartContact> = {};
  for (const { name, edge, faces } of seats) {
    const back: PartMeasure = plus(edge, times(faces === "bow" ? -1 : 1, size.thwartDepth));
    // The narrower of its two edges is what the sides leave of it.
    const width: PartMeasure = times(2, least(room(edge), room(back)));
    boards[name] = slabAlong(
      "pine",
      [edge, back].map((z) => ({
        z,
        x: [times(-1, room(z)), room(z)],
        y: [minus(seat, size.seatBoard), seat],
      })),
    );
    contacts[name] = seatContact(
      [width, size.thwartDepth],
      [0, seat, edge],
      faces === "bow" ? undefined : facing("+y", "-x"),
    );
  }
  if (rowing !== "sweeps") {
    Object.assign(solids, boards);
    Object.assign(sites, contacts);
  }
  return declareMechanismPart({
    members: { body: { solids, sites } },
    ...(rowing === "sweeps" && {
      groups: [{
        index: "bench",
        count: { name: "thwarts", value: count, least: 1, reason: "A crew with sweeps sits on a thwart." },
        each: memberGroup({ members: { body: { solids: boards, sites: contacts } } }),
      }],
    }),
    totalKg: size.mass,
    drawings,
  });
}
