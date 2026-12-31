import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeOverheadBin } from "../../../models/architecture/interior/AutoMovieArchetypeOverheadBin";
import { quotient } from "../../authored-measures/quotient";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { passageContact } from "../mechanism/passageContact";
import { plus } from "../mechanism/plus";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";

type Dimension = Exclude<
  AutoMovieArchetypeOverheadBin.AuthoredDimension,
  "mass" | "cornerRadius" | "latchTravel"
>;

/**
 * Declare a bin that opens toward `+Z`, whose bulging door hangs from its top edge until its latch
 * is pressed.
 *
 * Seen from the end, the door is an arc of a circle through both edges of the opening.
 */
export function declareOverheadBinPart(
  params: AutoMovieArchetypeOverheadBin.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    mass = AutoMovieArchetypeOverheadBin.REFERENCE.mass,
    latchTravel = AutoMovieArchetypeOverheadBin.REFERENCE.latchTravel,
    build,
    drawings,
    ...stated
  } = params;
  const { release } = { ...AutoMovieArchetypeOverheadBin.BUILD, ...build };
  const size = sized<Dimension>(AutoMovieArchetypeOverheadBin.REFERENCE, stated);
  const { width, height, depth, wall, bulge, mountHeight, latchDepth } = size;
  const x: PartMeasure = times(0.5, width);
  const front: PartMeasure = times(0.5, depth);
  // The shell stops behind the edge of the shut door.
  const lip: PartMeasure = minus(front, wall);
  const half: PartMeasure = times(0.5, height);
  const top: PartMeasure = plus(mountHeight, height);
  const middle: PartMeasure = plus(mountHeight, half);
  const floor: PartMeasure = plus(mountHeight, wall);
  const inner: PartMeasure = minus(width, times(2, wall));
  // The circle through the foot, the middle and the head of the door.
  const radius: PartMeasure = times(
    0.5,
    plus(bulge, { operator: "/", left: squared(half), right: bulge }),
  );
  const sunk: PartMeasure = minus(radius, bulge);
  const spread: PartMeasure = { function: "asin", of: quotient(half, radius) };
  const innerRadius: PartMeasure = minus(radius, wall);
  const cheekShape = {
    type: "extrusion" as const,
    outer: [
      {
        center: { x: 0, y: 0 },
        radii: { x: innerRadius, y: innerRadius },
        from: times(-1, spread),
        to: spread,
      },
    ],
    depth: wall,
  };
  const cheeks: Record<string, IPartSolid> = Object.fromEntries(
    ([
      ["cheekLeft", 0.5],
      ["cheekRight", -0.5],
    ] as const).map(([id, sign]) => [
      id,
      {
        material: "polycarbonate" as const,
        at: [times(sign, minus(width, wall)), middle, minus(front, sunk)] as const,
        turn: facing("+y", "+z"),
        shape: cheekShape,
        ...heft(0.1),
      },
    ]),
  );
  const face: PartMeasure = plus(front, bulge);
  const latch: PartPoint = [0, middle, plus(face, latchDepth)];
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          floor: blockSolid(
            "polycarbonate",
            [times(-1, x), mountHeight, times(-1, front)],
            [x, floor, lip],
            heft(1.6),
          ),
          roof: blockSolid(
            "polycarbonate",
            [times(-1, x), minus(top, wall), times(-1, front)],
            [x, top, lip],
            heft(1.6),
          ),
          back: blockSolid(
            "polycarbonate",
            [times(-1, x), floor, times(-1, front)],
            [x, minus(top, wall), minus(wall, front)],
            heft(1.2),
          ),
          left: blockSolid(
            "polycarbonate",
            [minus(x, wall), floor, minus(wall, front)],
            [x, minus(top, wall), lip],
            heft(0.6),
          ),
          right: blockSolid(
            "polycarbonate",
            [times(-1, x), floor, minus(wall, front)],
            [minus(wall, x), minus(top, wall), lip],
            heft(0.6),
          ),
        },
        sites: {
          mouth: passageContact(
            [inner, minus(height, times(2, wall))],
            [0, floor, lip],
            facing("+y", "-x"),
          ),
          inside: padContact([inner, minus(depth, times(2, wall))], [0, floor, 0], facing("+y")),
        },
      },
      doorHinge: {
        joint: {
          type: "hinge",
          at: [0, top, front],
          turn: facing("-x"),
          range: [0, size.doorTravel],
        },
        solids: {
          shell: {
            material: "polycarbonate",
            at: [times(-1, x), middle, minus(front, sunk)],
            // About `+X`, with the front at 90 degrees.
            turn: facing("+x", "-y"),
            shape: {
              type: "tube",
              arc: { from: minus(90, spread), to: plus(90, spread) },
              stations: [
                { y: 0, outer: radius, inner: minus(radius, wall) },
                { y: width, outer: radius, inner: minus(radius, wall) },
              ],
            },
            ...heft(3),
          },
          ...cheeks,
        },
      },
      latch: {
        on: "doorHinge",
        joint: { type: "slide", at: latch, turn: facing("-z"), range: [0, latchTravel] },
        solids: {
          button: boxSolid(
            "abs",
            // It stands in half the wall of the door.
            [size.latchWidth, size.latchHeight, plus(latchDepth, times(0.5, wall))],
            [0, middle, plus(face, times(0.5, latchDepth), times(-0.25, wall))],
            heft(0.05),
          ),
        },
        sites: {
          latchFace: padContact([size.latchWidth, size.latchHeight], latch, facing("+z")),
        },
      },
    },
    couplings: [
      AutoMovieArchetypeCoupling.hold({
        id: "doorHingeCatch", held: "doorHinge",
        while: [{ by: "latch", from: 0, to: times(release, latchTravel) }],
      }),
    ],
    totalKg: mass,
    drawings,
  });
}

function squared(length: PartMeasure): PartMeasure {
  return { operator: "*", left: length, right: length };
}
