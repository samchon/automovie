import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeShower as Shower } from "../../../models/architecture/interior/AutoMovieArchetypeShower";
import { builtCount } from "../../authored-measures/builtCount";
import type { IPartOutlet } from "../mechanism/IPartOutlet";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { blockSolid } from "../mechanism/blockSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { edgeContact } from "../mechanism/edgeContact";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { leaning } from "../mechanism/leaning";
import { middled } from "../mechanism/middled";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { passageContact } from "../mechanism/passageContact";
import { plus } from "../mechanism/plus";
import { releasing } from "../mechanism/releasing";
import { roundContact } from "../mechanism/roundContact";
import { seatContact } from "../mechanism/seatContact";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";

type Dimension = Exclude<Shower.Dimension, "mass">;

/**
 * Declare a shower stall with its back at `Z = 0` and its entry toward `+Z`, a wall seat on `+X`
 * and the valve and the head on `-X`.
 */
export function declareShowerPart(params: Shower.IPartParams = {}): IAutoMoviePartAssembly {
  const { mass = Shower.REFERENCE.mass, stream, build, drawings, ...stated } = params;
  const { threads: asked, ring } = { ...Shower.BUILD, ...build };
  const threads: number = builtCount(asked, 1);
  const size = sized<Dimension>(
    // The stem of a pressure-balance cartridge turns about 150 degrees.
    { ...middled<Shower.Dimension>(Shower.BANDS), ...Shower.REFERENCE, valveTurn: 150 },
    stated,
  );
  const { interior, wall, threshold, wallHeight, seatDepth, armRadius, headRadius } = size;
  const x: PartMeasure = times(0.5, interior);
  const side: PartMeasure = times(-0.5, interior);
  const outer: PartMeasure = plus(x, wall);
  const front: PartMeasure = plus(wall, interior);
  const centre: PartMeasure = plus(wall, x);
  const run: PartMeasure = minus(interior, size.seatGap);
  // The valve and the head stand across from the middle of the seat.
  const knob: PartMeasure = plus(wall, times(0.5, run));
  const seat: PartMeasure = plus(threshold, size.seat);
  const control: PartMeasure = plus(threshold, size.control);
  const headX: PartMeasure = plus(side, size.sprayReach);
  const spray: PartMeasure = plus(threshold, size.sprayHeight);
  const arm: PartMeasure = plus(spray, size.headThickness, armRadius);
  const outlets: Record<string, IPartOutlet> = {};
  if (stream !== undefined)
    for (let hole = 0; hole < threads; ++hole) {
      const { up, aside } = leaning(times(ring, headRadius), (360 * hole) / threads);
      outlets[`water${hole}`] = {
        material: "water",
        ...stream,
        flow: stream.flow / threads,
        by: "pouring",
        at: [plus(headX, up), spray, plus(knob, aside)],
        turn: facing("-y"),
      };
    }
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          tray: blockSolid("acrylic", [times(-1, outer), 0, 0], [outer, threshold, front], heft(15)),
          back: blockSolid(
            "acrylic",
            [times(-1, outer), threshold, 0],
            [outer, wallHeight, wall],
            heft(20),
          ),
          left: blockSolid(
            "acrylic",
            [x, threshold, wall],
            [outer, wallHeight, front],
            heft(18),
          ),
          right: blockSolid(
            "acrylic",
            [times(-1, outer), threshold, wall],
            [side, wallHeight, front],
            heft(18),
          ),
          seat: blockSolid(
            "acrylic",
            [minus(x, seatDepth), minus(seat, size.seatThickness), wall],
            [x, seat, plus(wall, run)],
            heft(6),
          ),
          arm: tubeSolid(
            "brass",
            [armRadius, 0],
            size.sprayReach,
            [side, arm, knob],
            { turn: facing("+x"), ...heft(0.4) },
          ),
          head: tubeSolid(
            "brass",
            [headRadius, 0],
            size.headThickness,
            [headX, spray, knob],
            heft(0.6),
          ),
          drain: tubeSolid(
            "stainlessSteel",
            [size.drainRadius, 0],
            size.drainRise,
            [0, threshold, centre],
            heft(0.3),
          ),
        },
        sites: {
          top: padContact([interior, interior], [0, threshold, centre], facing("+y")),
          threshold: edgeContact(interior, [0, threshold, front], facing("+y")),
          entry: passageContact(
            [interior, minus(wallHeight, threshold)],
            [0, threshold, front],
            facing("+y", "-x"),
          ),
          seat: seatContact([run, seatDepth], [minus(x, seatDepth), seat, knob], facing("+y", "+z")),
          spray: roundContact(headRadius, [headX, spray, knob], facing("-y")),
        },
      },
      control: {
        joint: {
          type: "hinge",
          at: [side, control, knob],
          turn: facing("+x"),
          range: [0, size.valveTurn],
        },
        solids: {
          valve: tubeSolid(
            "brass",
            [size.valveRadius, 0],
            size.valveProjection,
            [side, control, knob],
            { turn: facing("+x"), ...heft(0.5) },
          ),
        },
        sites: {
          controlFace: roundContact(
            size.valveRadius,
            [plus(side, size.valveProjection), control, knob] satisfies PartPoint,
            facing("+x"),
          ),
        },
      },
    },
    ...(stream === undefined || threads === 0
      ? {}
      : { channels: [releasing("pouring")], outlets }),
    ...(stream === undefined
      ? {}
      : { counts: { threads: { count: asked, least: 1, reason: "Water runs in a thread." } } }),
    totalKg: mass,
    drawings,
  });
}
