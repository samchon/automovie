import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeWashingMachine as WashingMachine } from "../../../models/architecture/interior/AutoMovieArchetypeWashingMachine";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { boxSolid } from "../mechanism/boxSolid";
import { caseSolids } from "../mechanism/caseSolids";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { heft } from "../mechanism/heft";
import { middled } from "../mechanism/middled";
import { middling } from "../mechanism/middling";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { pointContact } from "../mechanism/pointContact";
import { roundContact } from "../mechanism/roundContact";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { turning } from "../mechanism/turning";
import { piercedBoard } from "./piercedBoard";
import { turnedKnob } from "./turnedKnob";

type Dimension = Exclude<WashingMachine.Dimension, "mass">;

/** The ways from the axis of the drum to its eight sides, the first one down. */
const SIDES: readonly (readonly [x: number, y: number])[] = [
  [0, -1],
  [Math.SQRT1_2, -Math.SQRT1_2],
  [1, 0],
  [Math.SQRT1_2, Math.SQRT1_2],
  [0, 1],
  [-Math.SQRT1_2, Math.SQRT1_2],
  [-1, 0],
  [-Math.SQRT1_2, -Math.SQRT1_2],
];

/**
 * Declare a front loader with its back at `Z = 0`, whose drum turns in a tub behind a round door.
 *
 * The front closes round a square opening of the clear width, whose corners the rubber lip fills
 * and the shut door covers.
 */
export function declareWashingMachinePart(
  params: WashingMachine.IPartParams = {},
): IAutoMoviePartAssembly {
  const { build: own, mass, drawings, ...stated } = params;
  const { panel, door, swing, lip, sheet, gap, shaft, handle, dial } = {
    ...WashingMachine.BUILD,
    ...own,
  };
  const size = sized<Dimension>(middled<WashingMachine.Dimension>(WashingMachine.BANDS), stated);
  const { height, width, depth, drumFlat, drumDepth, lipRadius } = size;
  const radius: PartMeasure = times(0.5, size.door);
  const x: PartMeasure = times(0.5, width);
  const front: PartMeasure = minus(depth, door);
  const axis: PartMeasure = minus(height, panel, radius);
  const entry: PartMeasure = minus(front, lip);
  const drumFront: PartMeasure = minus(entry, gap);
  const drumBack: PartMeasure = minus(drumFront, drumDepth);
  const tubBack: PartMeasure = minus(drumBack, sheet + gap);
  const shell: PartMeasure = plus(drumFlat, sheet);
  // Width of a side of the drum, and the way to the corners between two, over its way from the axis.
  const span: number = 2 * (Math.SQRT2 - 1);
  const corner: number = Math.SQRT2 * Math.sqrt(2 - Math.SQRT2);
  const tub: PartMeasure = plus(times(corner, shell), gap);
  const along = (z: PartMeasure): PartPoint => [0, axis, z];
  const round = (
    material: IPartSolid["material"],
    radii: readonly [PartMeasure, PartMeasure],
    from: PartMeasure,
    length: PartMeasure,
    kg: number,
  ): IPartSolid =>
    tubeSolid(material, radii, length, along(from), { turn: facing("+z"), ...heft(kg) });
  const staves: Record<string, IPartSolid> = {};
  SIDES.forEach(([way, up], index) => {
    const far: PartMeasure = plus(drumFlat, 0.5 * sheet);
    staves[`side${index}`] = boxSolid(
      "steel",
      [times(span, drumFlat), sheet, drumDepth],
      [times(way, far), plus(axis, times(up, far)), plus(drumBack, times(0.5, drumDepth))],
      { turn: turning("z", 45 * index, facing("+y")), ...heft(0.7) },
    );
  });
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
            [times(Math.SQRT2, lipRadius), lipRadius],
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
            [free, minus(axis, 0.5 * handle.length), bar],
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
          ...staves,
          back: round("steel", [shell, 0], minus(drumBack, sheet), sheet, 1.5),
          shaft: round("steel", [shaft, 0], tubBack, gap, 1),
        },
      },
      dial: turnedKnob("dial", [minus(x, dial.inset), minus(height, 0.5 * panel), front], dial, [
        -dial.turn,
        dial.turn,
      ]),
    },
    totalKg: mass ?? middling(WashingMachine.BANDS.mass!),
    drawings,
  });
}
