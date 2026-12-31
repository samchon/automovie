import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeShower } from "../../../models/architecture/interior/AutoMovieArchetypeShower";
import { AutoMovieArchetypePart } from "../../../models/core/AutoMovieArchetypePart";
import { MOST_COPIES } from "../../authored-measures/MOST_COPIES";
import { countLimit } from "../../authored-measures/countLimit";
import type { IPartFixture } from "../mechanism/IPartFixture";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { blockSolid } from "../mechanism/blockSolid";
import { declareDrawnPart } from "../mechanism/declareDrawnPart";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { edgeContact } from "../mechanism/edgeContact";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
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

type Dimension = Exclude<AutoMovieArchetypeShower.Dimension, "mass">;

const IDENTITY_FRAME = {
  xyz: [0, 0, 0] as const,
  xyzw: [0, 0, 0, 1] as const,
};

/**
 * Declare a shower stall with its back at `Z = 0` and its entry toward `+Z`, a wall seat on `+X`
 * and the valve and the head on `-X`.
 */
export function declareShowerPart(params: AutoMovieArchetypeShower.IPartParams = {}): IAutoMoviePartAssembly {
  const { mass = AutoMovieArchetypeShower.REFERENCE.mass, stream, build, drawings, ...stated } = params;
  const { threads, ring } = { ...AutoMovieArchetypeShower.BUILD, ...build };
  const size = sized<Dimension>(
    // The stem of a pressure-balance cartridge turns about 150 degrees.
    { ...middled<AutoMovieArchetypeShower.Dimension>(AutoMovieArchetypeShower.BANDS), ...AutoMovieArchetypeShower.REFERENCE, valveTurn: 150 },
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
  const fixtures: Record<string, IPartFixture> = {};
  if (stream !== undefined) {
    const nozzle: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
      base: "anchor",
      uses: {
        anchor: AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.frame({
            base: { frame: IDENTITY_FRAME, accepts: "base" },
            tip: {
              frame: { xyz: [{ dimension: "radius" }, 0, 0], xyzw: [0, 0, 0, 1] },
              accepts: "support",
            },
          }),
        ),
        jet: AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.leaf({
            element: {
              shape: { type: "box", width: 0.001, height: 0.001, depth: 0.001 },
              material: stream.material ?? "water",
              weight: { type: "drawing" },
            },
            ports: { origin: { frame: IDENTITY_FRAME, accepts: "base" } },
          }),
        ),
      },
      joins: {
        jet: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("anchor", "tip"), AutoMovieArchetypePart.ref("jet", "origin")),
      },
      ports: { base: AutoMovieArchetypePart.ref("anchor", "base") },
    });
    const sprayRing = declareDrawnPart<"threads" | "radius">(
      {
        family: "showerHead",
        units: { threads: "", radius: "m" },
        limits: { threads: countLimit(1, "Water runs in a thread.", MOST_COPIES) },
      },
      { threads, radius: times(ring, headRadius) },
      ({ threads: count }) => AutoMovieArchetypePart.assemble({
        base: "center",
        uses: {
          center: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ base: { frame: IDENTITY_FRAME, accepts: "base" } })),
          water: AutoMovieArchetypePart.use(nozzle, {
            course: { shape: { type: "circle" }, count, least: 0 },
          }),
        },
        joins: {},
        ports: { base: AutoMovieArchetypePart.ref("center", "base") },
        controls: {
          pouring: { channel: "pouring", enabled: { operator: ">", left: count, right: 0 } },
        },
        rig: { channels: [releasing("pouring")] },
        outputs: [
          {
            channel: "pouring",
            factor: { operator: "/", left: stream.flow, right: count },
            to: {
              type: "stream",
              part: "water",
              speed: stream.speed,
              falls: stream.falls,
            },
          },
        ],
      }),
    );
    fixtures.sprayRing = {
      part: sprayRing,
      by: { at: [headX, spray, knob], turn: facing("-y") },
      controls: { pouring: "pouring" },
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
    ...(Object.keys(fixtures).length === 0 ? {} : { fixtures }),
    totalKg: mass,
    drawings,
  });
}
