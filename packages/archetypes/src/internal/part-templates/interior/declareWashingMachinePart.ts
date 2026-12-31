import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeWashingMachine } from "../../../models/architecture/interior/AutoMovieArchetypeWashingMachine";
import { DRUM_SIDES } from "../../cabinet-and-appliance/DRUM_SIDES";
import { drumLaws } from "../../cabinet-and-appliance/drumLaws";
import { declareDrawnPart } from "../mechanism/declareDrawnPart";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { caseSolids } from "../mechanism/caseSolids";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { heft } from "../mechanism/heft";
import { middled } from "../mechanism/middled";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { pointContact } from "../mechanism/pointContact";
import { roundContact } from "../mechanism/roundContact";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { piercedBoard } from "./piercedBoard";
import { turnedKnob } from "./turnedKnob";

type Dimension = AutoMovieArchetypeWashingMachine.Dimension | "drumShell" | "drumHalfAngle" | "drumCorner" | "lipOuter";

const octagon = (flat: PartMeasure) => [
  {
    center: { x: 0, y: 0 },
    radii: { x: flat, y: flat },
    from: { dimension: "drumHalfAngle" },
    to: plus(360, { dimension: "drumHalfAngle" }),
    segments: DRUM_SIDES,
    touch: "face" as const,
  },
];

/**
 * Declare a front loader with its back at `Z = 0`, whose drum turns in a tub behind a round door.
 *
 * The front closes round a square opening of the clear width, whose corners the rubber lip fills
 * and the shut door covers.
 */
export function declareWashingMachinePart(
  params: AutoMovieArchetypeWashingMachine.IPartParams = {},
): IAutoMoviePartAssembly {
  const { build: own, drawings, ...stated } = params;
  const { panel, door, swing, lip, sheet, gap, shaft, handle, dial } = {
    ...AutoMovieArchetypeWashingMachine.BUILD,
    ...own,
  };
  return declareDrawnPart<Dimension>(
    {
      family: "washingMachine",
      units: {
        ...AutoMovieArchetypeWashingMachine.UNITS,
        drumShell: "m",
        drumHalfAngle: "degrees",
        drumCorner: "m",
        lipOuter: "m",
      },
      laws: {
        ...drumLaws(sheet),
        lipOuter: { type: "distance", offsets: ["lipRadius", "lipRadius"] },
      },
    },
    sized<Dimension>(
      middled<AutoMovieArchetypeWashingMachine.Dimension>(AutoMovieArchetypeWashingMachine.BANDS),
      stated,
    ),
    (size) => {
      const { height, width, depth, drumFlat, drumDepth, lipRadius } = size;
      const radius: PartMeasure = times(0.5, size.door);
      const x: PartMeasure = times(0.5, width);
      const front: PartMeasure = minus(depth, door);
      const axis: PartMeasure = minus(height, panel, radius);
      const entry: PartMeasure = minus(front, lip);
      const drumFront: PartMeasure = minus(entry, gap);
      const drumBack: PartMeasure = minus(drumFront, drumDepth);
      const tubBack: PartMeasure = minus(drumBack, plus(sheet, gap));
      const shell = size.drumShell;
      const tub = plus(size.drumCorner, gap);
      const along = (z: PartMeasure): PartPoint => [0, axis, z];
      const round = (
        material: IPartSolid["material"],
        radii: readonly [PartMeasure, PartMeasure],
        from: PartMeasure,
        length: PartMeasure,
        kg: number,
      ): IPartSolid =>
        tubeSolid(material, radii, length, along(from), { turn: facing("+z"), ...heft(kg) });
      const free: PartMeasure = minus(radius, handle.inset);
      const bar: PartMeasure = plus(depth, handle.radius);
      return declareMechanismPart({
        members: {
          body: {
            solids: {
              ...caseSolids(
                "steel",
                [times(-1, x), 0, 0],
                [x, height, front],
                sheet,
                ["left", "right", "back", "bottom", "roof"],
                heft(5),
              ),
              ...piercedBoard(
                "steel",
                "front",
                [minus(sheet, x), sheet, entry],
                [minus(x, sheet), minus(height, sheet), front],
                [
                  {
                    y: axis,
                    height: times(2, lipRadius),
                    across: { x: 0, width: times(2, lipRadius) },
                  },
                ],
                heft(1.5),
              ),
              // It reaches the corners of the square opening, a little behind the front.
              lip: round(
                "rubber",
                [size.lipOuter, lipRadius],
                entry,
                minus(lip, sheet),
                1.5,
              ),
              tub: round("polypropylene", [plus(tub, sheet), tub], tubBack, minus(entry, tubBack), 12),
              tubBack: round(
                "polypropylene",
                [plus(tub, sheet), 0],
                minus(tubBack, sheet),
                sheet,
                5,
              ),
            },
            sites: {
              drumAperture: {
                ...roundContact(lipRadius, along(front), facing("+z")),
                width: times(2, lipRadius),
                depth: times(2, lipRadius),
              },
              loadMouth: pointContact(along(front), facing("+y")),
              drumEntry: pointContact(along(entry), facing("+y")),
              drumSeat: pointContact([0, minus(axis, drumFlat), drumFront], facing("+y")),
              top: padContact([width, depth], [0, height, times(0.5, depth)], facing("+y")),
            },
          },
          door: {
            joint: {
              type: "hinge",
              at: [times(-1, radius), axis, depth],
              turn: facing("-y", "+x"),
              range: [0, swing],
            },
            solids: {
              ring: round("abs", [radius, lipRadius], front, door, 1.5),
              glass: round("glass", [lipRadius, 0], front, times(0.5, door), 1.5),
              handle: tubeSolid(
                "abs",
                [handle.radius, 0],
                handle.length,
                [free, minus(axis, times(0.5, handle.length)), bar],
                heft(0.1),
              ),
            },
            sites: {
              doorGrip: gripContact(
                handle.length,
                handle.radius,
                [free, axis, bar],
                facing("+z", "+y"),
              ),
            },
          },
          drum: {
            joint: { type: "hinge", at: along(entry), turn: facing("+z"), range: "endless" },
            solids: {
              drum: {
                material: "steel",
                at: along(plus(drumBack, times(0.5, drumDepth))),
                shape: {
                  type: "extrusion",
                  outer: octagon(shell),
                  holes: [octagon(drumFlat)],
                  depth: drumDepth,
                },
                ...heft(5.6),
              },
              back: {
                material: "steel",
                at: along(minus(drumBack, times(0.5, sheet))),
                shape: {
                  type: "extrusion",
                  outer: octagon(shell),
                  depth: sheet,
                },
                ...heft(1.5),
              },
              shaft: round("steel", [shaft, 0], tubBack, gap, 1),
            },
          },
          dial: turnedKnob("dial", [minus(x, dial.inset), minus(height, times(0.5, panel)), front], dial, [
            times(-1, dial.turn),
            dial.turn,
          ]),
        },
        totalKg: size.mass,
        drawings,
      });
    },
  );
}
