import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeToilet } from "../../../models/architecture/interior/AutoMovieArchetypeToilet";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { barSolid } from "../mechanism/barSolid";
import { blockSolid } from "../mechanism/blockSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { heft } from "../mechanism/heft";
import { middled } from "../mechanism/middled";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { seatContact } from "../mechanism/seatContact";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";

type Dimension = Exclude<AutoMovieArchetypeToilet.Dimension, "mass" | "floorDepth" | "floorWidth" | "footDepth">;

/**
 * Declare a toilet with its back at `Z = 0`, whose seat ring and lid turn on one line behind the
 * ring.
 *
 * Seat, lid and bowl are half round in front and straight behind the middle of that half circle.
 */
export function declareToiletPart(params: AutoMovieArchetypeToilet.IPartParams = {}): IAutoMoviePartAssembly {
  const { mass = AutoMovieArchetypeToilet.REFERENCE.mass, open = 90, flush: own, drawings, ...stated } = params;
  const flush: AutoMovieArchetypeToilet.IFlush = { ...AutoMovieArchetypeToilet.FLUSH, ...own };
  const size = sized<Dimension>(
    { ...middled<AutoMovieArchetypeToilet.Dimension>(AutoMovieArchetypeToilet.BANDS), ...AutoMovieArchetypeToilet.REFERENCE },
    stated,
  );
  const { width, length, seat, seatDepth, openingWidth, wallGap } = size;
  const outer: PartMeasure = times(0.5, width);
  const inner: PartMeasure = times(0.5, openingWidth);
  const foot: PartMeasure = times(0.5, size.footWidth);
  const rim: PartMeasure = minus(seat, size.ring);
  const under: PartMeasure = minus(rim, size.wellDepth);
  const back: PartMeasure = minus(length, seatDepth);
  // The middle of the half circle in front, and the straight back of the opening.
  const centre: PartMeasure = minus(length, outer);
  const rear: PartMeasure = minus(plus(centre, inner), size.openingDepth);
  const front: PartMeasure = plus(wallGap, size.tankDepth);
  const half = { from: 0, to: 180 } as const;

  /** A rim round the opening from one height to another. */
  const horseshoe = (
    name: string,
    material: IPartSolid["material"],
    low: PartMeasure,
    high: PartMeasure,
    kg: number,
  ): Readonly<Record<string, IPartSolid>> => ({
    [`${name}Bow`]: {
      material,
      at: [0, low, centre],
      shape: {
        type: "tube",
        arc: half,
        stations: [
          { y: 0, outer, inner },
          { y: minus(high, low), outer, inner },
        ],
      },
      ...heft(times(2, kg)),
    },
    [`${name}Right`]: blockSolid(
      material,
      [times(-1, outer), low, rear],
      [times(-1, inner), high, centre],
      heft(kg),
    ),
    [`${name}Left`]: blockSolid(material, [inner, low, rear], [outer, high, centre], heft(kg)),
    [`${name}Back`]: blockSolid(
      material,
      [times(-1, outer), low, back],
      [outer, high, rear],
      heft(kg),
    ),
  });
  const pivot = {
    x: plus(times(-0.5, size.tankWidth), flush.aside),
    y: minus(size.tankTop, flush.below),
    z: plus(front, flush.stand),
  } as const;
  const end: PartMeasure = plus(pivot.x, flush.length);
  const thick = times(0.5, flush.thick);
  const lifting = {
    type: "hinge",
    at: [0, seat, back],
    // What lies in front of the line goes up.
    turn: facing("-x"),
    range: [0, open],
  } as const;
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          ...horseshoe("bowl", "porcelain", under, rim, 3),
          // Under the round front of the bowl, which it closes.
          foot: {
            material: "porcelain",
            at: [0, 0, centre],
            shape: {
              type: "tube",
              stations: [
                { y: 0, outer: foot, inner: 0 },
                { y: under, outer, inner: 0 },
              ],
            },
            ...heft(6),
          },
          pedestal: blockSolid(
            "porcelain",
            [times(-1, foot), 0, rear],
            [foot, under, centre],
            heft(3),
          ),
          rear: blockSolid(
            "porcelain",
            [times(-1, foot), 0, wallGap],
            [foot, rim, back],
            heft(5),
          ),
          throat: blockSolid("porcelain", [times(-1, foot), 0, back], [foot, under, rear], heft(1)),
          tank: blockSolid(
            "porcelain",
            [times(-0.5, size.tankWidth), rim, wallGap],
            [times(0.5, size.tankWidth), size.tankTop, front],
            heft(12),
          ),
        },
      },
      ring: {
        joint: lifting,
        solids: horseshoe("ring", "polypropylene", rim, seat, 0.25),
        sites: { seat: seatContact([width, seatDepth], [0, seat, length]) },
      },
      lid: {
        // It stands open against the tank.
        joint: { ...lifting, home: open },
        solids: {
          bow: {
            material: "polypropylene",
            at: [0, seat, centre],
            shape: {
              type: "tube",
              arc: half,
              stations: [
                { y: 0, outer, inner: 0 },
                { y: size.lid, outer, inner: 0 },
              ],
            },
            ...heft(0.7),
          },
          plate: blockSolid(
            "polypropylene",
            [times(-1, outer), seat, back],
            [outer, plus(seat, size.lid), centre],
            heft(0.8),
          ),
        },
      },
      flush: {
        joint: {
          type: "hinge",
          at: [pivot.x, pivot.y, pivot.z],
          // Its free end goes down.
          turn: facing("-z"),
          range: [0, flush.turn],
        },
        solids: {
          stem: tubeSolid("steel", [thick, 0], flush.stand, [pivot.x, pivot.y, front], {
            turn: facing("+z"),
            ...heft(0.03),
          }),
          lever: barSolid(
            "steel",
            [thick, 0],
            [pivot.x, pivot.y, pivot.z],
            [end, pivot.y, pivot.z],
            heft(0.07),
          ),
        },
        sites: {
          flushGrip: gripContact(
            flush.length,
            thick,
            [plus(pivot.x, times(0.5, flush.length)), pivot.y, pivot.z],
            facing("+y"),
          ),
        },
      },
    },
    couplings: [
      {
        // The lid lies on the ring at the lowest, and a raised ring takes it along.
        type: "sum",
        id: "lidOverRing",
        terms: [
          { coordinate: { of: "lid" }, factor: 1 },
          { coordinate: { of: "ring" }, factor: -1 },
        ],
        range: { least: 0, most: open },
      },
    ],
    totalKg: mass,
    drawings,
  });
}
