import type { AutoMovieArchetypeDinghy } from "../../../models/vehicles/water/AutoMovieArchetypeDinghy";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { boxSolid } from "../mechanism/boxSolid";
import { least } from "../mechanism/least";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { product } from "../mechanism/product";
import { tapering } from "../mechanism/tapering";
import { tilted } from "../mechanism/tilted";
import { times } from "../mechanism/times";
import { slabAlong } from "./slabAlong";

/** One cross-section of the hull, stated for one side. */
interface ISection {
  readonly z: PartMeasure;

  /** Half its width at the rim. */
  readonly half: PartMeasure;

  /** The bottom under the water, below zero where it lies over it. */
  readonly depth: PartMeasure;

  /** Half the width of the strip along the middle, in which the slot of the daggerboard is cut. */
  readonly strip: PartMeasure;
}

type Point = Readonly<Record<"x" | "y" | "z", PartMeasure>>;

const MATERIAL = "polyethylene";

/**
 * The hull of a sailing dinghy: two halves of a shell that a strip joins before and behind the slot
 * of its daggerboard, the case of that slot and the floor of the cockpit round it.
 */
export function dinghyHull(
  { stern: hind, flat, entry: closes, bow: front, section, floor, slide, fit, rig }: AutoMovieArchetypeDinghy.IBuild,
  size: Readonly<Record<AutoMovieArchetypeDinghy.Dimension, PartMeasure>>,
): Readonly<{
  solids: Readonly<Record<string, IPartSolid>>;

  /** The height of its inside over the water in the middle, forward of its broadest part. */
  bilge: (z: PartMeasure) => PartMeasure;
}> {
  const { length, beam, rim, draft, plank, bilge, boardAhead, boardChord } = size;
  /** How far a bottom lies under the water, by its height in shares of the rim or of the draft. */
  const under = (share: number): PartMeasure => {
    const below = least(0, share);
    const above = minus(share, below);
    return minus(0, times(below, draft), times(above, rim));
  };
  const room: PartMeasure = plus(times(0.5, size.boardThickness), slide);
  const slot: PartMeasure = plus(room, plank);
  const middle = (z: PartMeasure): ISection => ({
    z,
    half: times(0.5, beam),
    depth: draft,
    strip: slot,
  });
  // The strip of a closing section narrows with the hull.
  const closing = (along: number, half: number, keel: number): ISection => ({
    z: times(along, length),
    half: times(half, beam),
    depth: under(keel),
    strip: times(section.strip, times(half, beam)),
  });
  const stern: ISection = closing(-0.5, hind.half, hind.keel);
  const quarter: ISection = middle(times(minus(0, flat.aft), length));
  const shoulder: ISection = middle(times(flat.fore, length));
  const entry: ISection = closing(closes.along, closes.half, closes.keel);
  const bow: ISection = closing(0.5, front.half, front.keel);
  const run: readonly ISection[] = [stern, quarter, shoulder, entry, bow];
  /** One side of a section from the rim to the middle strip, `lift` over its outer face. */
  const outline = (
    sign: 1 | -1,
    { z, half, depth, strip }: ISection,
    share: number,
    lift: PartMeasure,
  ): readonly Point[] => {
    const inside: PartMeasure = minus(lift, depth);
    const side: PartMeasure = times(sign, times(share, half));
    const points: readonly Point[] = [
      { x: side, y: rim, z },
      { x: times(section.chine, side), y: plus(inside, bilge), z },
      { x: times(section.flat, side), y: inside, z },
      { x: times(sign, strip), y: inside, z },
    ];
    return sign < 0 ? points : [...points].reverse();
  };
  const shell = (sign: 1 | -1): IPartSolid => ({
    ...BY_VOLUME,
    material: MATERIAL,
    at: [0, 0, 0],
    ports: {
      chainplate: {
        accepts: "support",
        frame: {
          xyz: [0, minus(rim, rig.under), minus(size.mastAhead, rig.abaft)],
          xyzw: [0, 0, 0, 1],
        },
        project: { type: "enter", toward: [sign, 0, 0] },
      },
    },
    shape: {
      type: "loft",
      outer: run.map((at) => outline(sign, at, 1, 0)),
      inner: run.map((at) => outline(sign, at, section.inner, plank)),
    },
  });
  const keel = (sections: readonly ISection[]): IPartSolid =>
    slabAlong(
      MATERIAL,
      sections.map(({ z, strip, depth }) => ({
        z,
        x: [times(-1, strip), strip],
        y: [times(-1, depth), minus(plank, depth)],
      })),
    );
  /** What closes an end across both sides. */
  const closed = (end: ISection, inward: 1 | -1): IPartSolid => ({
    ...BY_VOLUME,
    material: MATERIAL,
    at: [0, 0, 0],
    shape: {
      type: "loft",
      outer: [end.z, plus(end.z, times(inward, plank))].map((z) => [
        ...outline(-1, { ...end, z }, 1, 0).slice(0, 3),
        ...outline(1, { ...end, z }, 1, 0).slice(1),
      ]),
    },
  });
  const reach: PartMeasure = plus(times(0.5, boardChord), slide);
  const slotAft: PartMeasure = minus(boardAhead, reach);
  const slotFore: PartMeasure = plus(boardAhead, reach);
  const caseHeight: PartMeasure = plus(draft, size.trunkTop);
  const caseMiddle: PartMeasure = times(0.5, minus(size.trunkTop, draft));
  const gapWidth: PartMeasure = plus(slide, plank);
  const cheek = (sign: 1 | -1): IPartSolid =>
    boxSolid(
      MATERIAL,
      [plank, caseHeight, plus(boardChord, times(2, gapWidth))],
      [times(sign, plus(room, times(0.5, plank))), caseMiddle, boardAhead],
      BY_VOLUME,
    );
  const end = (z: PartMeasure, way: 1 | -1): IPartSolid =>
    boxSolid(
      MATERIAL,
      [times(2, room), caseHeight, plank],
      [0, caseMiddle, plus(z, times(0.5, times(way, plank)))],
      BY_VOLUME,
    );
  // The floor follows the sides inside them and lets the case through.
  const breadth: PartMeasure = product(size.floorWidth, beam);
  const edge: readonly (readonly [z: PartMeasure, half: PartMeasure])[] = [
    [times(minus(0, floor.aft.along), length), times(floor.aft.half, breadth)],
    [quarter.z, times(0.5, breadth)],
    [shoulder.z, times(0.5, breadth)],
    [times(floor.fore.along, length), times(floor.fore.half, breadth)],
  ];
  const hole: PartMeasure = plus(slot, fit);
  const gap: PartMeasure = plus(plank, fit);
  const depthAt = (z: PartMeasure): PartMeasure =>
    least(draft, tapering(z, [shoulder.z, draft], [entry.z, entry.depth]));
  return {
    solids: {
      leftShell: shell(1),
      rightShell: shell(-1),
      aftKeel: keel([stern, quarter, middle(slotAft)]),
      foreKeel: keel([middle(slotFore), shoulder, entry, bow]),
      transom: closed(stern, 1),
      stem: closed(bow, -1),
      leftCase: cheek(1),
      rightCase: cheek(-1),
      foreCase: end(slotFore, 1),
      aftCase: end(slotAft, -1),
      cockpit: {
        ...BY_VOLUME,
        material: MATERIAL,
        at: [0, minus(size.floorHeight, times(0.5, size.floorBoard)), 0],
        // Its outline runs to the bow.
        turn: tilted("x", 90),
        shape: {
          type: "extrusion",
          outer: [
            ...edge.map(([z, half]) => ({ x: half, y: z })),
            ...[...edge].reverse().map(([z, half]) => ({ x: times(-1, half), y: z })),
          ],
          holes: [
            [
              { x: hole, y: minus(slotAft, gap) },
              { x: hole, y: plus(slotFore, gap) },
              { x: times(-1, hole), y: plus(slotFore, gap) },
              { x: times(-1, hole), y: minus(slotAft, gap) },
            ],
          ],
          depth: size.floorBoard,
        },
      },
    },
    bilge: (z) => minus(plank, depthAt(z)),
  };
}
