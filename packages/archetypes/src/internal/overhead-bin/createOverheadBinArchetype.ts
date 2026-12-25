import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeOverheadBin } from "../../models/architecture/interior/AutoMovieArchetypeOverheadBin";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { shutUntil } from "../rig-ties/shutUntil";
import { OVERHEAD_BIN_BUILD } from "./OVERHEAD_BIN_BUILD";
import { OVERHEAD_BIN_COLORS } from "./OVERHEAD_BIN_COLORS";
import { OVERHEAD_BIN_UNITS } from "./OVERHEAD_BIN_UNITS";

type Dimension = AutoMovieArchetypeOverheadBin.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Outline = readonly IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelOutlinePoint,
  Dimension
>[];

const ENDS = [
  { name: "left", sign: -0.5 },
  { name: "right", sign: 0.5 },
] as const;

/**
 * An open-fronted shell with a bulging door hung from its top edge and a push
 * latch at the door's foremost line.
 *
 * Every outline is a side view: local X runs forward, local Y up and the
 * thickness across the bin, so left (`+X` of the model) is local `-Z`.
 *
 * The latch holds the shut door until it is pressed. The open door stays where
 * it is left.
 */
export function createOverheadBinArchetype(
  params: AutoMovieArchetypeOverheadBin.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeOverheadBin.Affordance,
  Dimension
> {
  const { location, id, build: made, colors: painted, ...fixed } = params;
  const build = { ...OVERHEAD_BIN_BUILD, ...made };
  const colors = { ...OVERHEAD_BIN_COLORS, ...painted };
  const corner = quantity<Dimension>("cornerRadius");
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const depth = quantity<Dimension>("depth");
  const wall = quantity<Dimension>("wall");
  const bulge = quantity<Dimension>("bulge");
  const latchDepth = quantity<Dimension>("latchDepth");
  const front: Value = scaled(0.5, depth);
  const rear: Value = difference(corner, front);
  const middle: Value = scaled(0.5, height);
  const upper: Value = difference(height, corner);
  const underTop: Value = difference(height, wall);
  const innerHeight: Value = difference(height, scaled(2, wall));
  const innerWidth: Value = difference(width, scaled(2, wall));
  const innerCorner: Value = difference(corner, wall);
  const sunk: Value = scaled(0.5, wall);
  const lining: Outline = [
    { x: front, y: wall },
    {
      center: { x: rear, y: corner },
      radii: { x: innerCorner, y: innerCorner },
      from: 270,
      to: 180,
    },
    {
      center: { x: rear, y: upper },
      radii: { x: innerCorner, y: innerCorner },
      from: 180,
      to: 90,
    },
    { x: front, y: underTop },
  ];
  const model = { axes: "model" } as const;
  return {
    type: "model",
    location,
    id: id ?? "overheadBin",
    name: "overhead luggage bin",
    draw: {
      family: "overheadBin",
      units: OVERHEAD_BIN_UNITS,
      seed,
      fixed,
      limits: authoredLimits(OVERHEAD_BIN_UNITS, {
        width: "The bin runs along the cabin.",
        height: "The bin takes standing bags.",
        depth: "The bin reaches back to the cabin wall.",
        wall: "The shell is a solid panel.",
        bulge: "The door curves out into the cabin.",
        cornerRadius: "The shell's two rear corners are round.",
        doorTravel: "The door opens.",
        mountHeight: "The bin hangs above the floor.",
        latchWidth: "A hand presses the latch.",
        latchHeight: "A hand presses the latch.",
        latchDepth: "The latch stands proud of the door.",
        latchTravel: "The latch moves when pressed.",
        mass: "Weigh the empty bin.",
      }),
      // The door's outer face is half an ellipse seen from the side. Drawn as
      // wide as it is high, it is a circle, and the latch's rear corner lies on
      // the door while it is no further from the middle than the face.
      laws: {
        latchEdge: {
          operator: "/",
          left: {
            operator: "*",
            left: bulge,
            right: quantity<Dimension>("latchHeight"),
          },
          right: height,
        },
        latchSeat: difference(bulge, scaled(0.5, wall)),
        latchReach: { type: "distance", offsets: ["latchEdge", "latchSeat"] },
      },
      constraints: [
        {
          terms: { height: 1, cornerRadius: -2 },
          minimum: 0,
          open: "minimum",
          reason: "Two rounded rear corners fit in the shell's height.",
        },
        {
          terms: { depth: 1, cornerRadius: -1 },
          minimum: 0,
          open: "minimum",
          reason: "A rounded rear corner fits in the shell's depth.",
        },
        {
          terms: { cornerRadius: 1, wall: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The rear corners stay round inside the wall.",
        },
        {
          terms: { bulge: 1, wall: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The door curves inside its own wall too.",
        },
        {
          terms: { width: 1, latchWidth: -1 },
          minimum: 0,
          reason: "The latch is no wider than the door.",
        },
        {
          terms: { bulge: 1, latchReach: -1 },
          minimum: 0,
          reason: "The latch is seated in the curved door over its whole height.",
        },
        {
          terms: { latchDepth: 1, latchTravel: -1 },
          minimum: 0,
          reason: "A pressed latch stays proud of the door.",
        },
        {
          terms: { wall: 0.5, latchTravel: -1 },
          minimum: 0,
          reason: "A pressed latch stays inside the door's wall.",
        },
      ],
    },
    parts: [
      {
        id: "shell",
        color: colors.shell,
        shape: {
          type: "extrusion",
          outer: [
            { x: front, y: 0 },
            ...lining,
            { x: front, y: height },
            {
              center: { x: rear, y: upper },
              radii: { x: corner, y: corner },
              from: 90,
              to: 180,
            },
            {
              center: { x: rear, y: corner },
              radii: { x: corner, y: corner },
              from: 180,
              to: 270,
            },
          ],
          depth: width,
        },
      },
      ...ENDS.map(({ name }) => ({
        id: `end-${name}`,
        color: colors.shell,
        shape: { type: "extrusion" as const, outer: lining, depth: wall },
      })),
      {
        id: "door",
        color: colors.door,
        shape: {
          type: "extrusion",
          outer: [
            {
              center: { x: 0, y: 0 },
              radii: { x: bulge, y: middle },
              from: -90,
              to: 90,
            },
            {
              center: { x: 0, y: 0 },
              radii: {
                x: difference(bulge, wall),
                y: difference(middle, wall),
              },
              from: 90,
              to: -90,
            },
          ],
          depth: width,
        },
      },
      ...ENDS.map(({ name }) => ({
        id: `cheek-${name}`,
        color: colors.door,
        shape: {
          type: "extrusion" as const,
          outer: [
            {
              center: { x: 0, y: 0 },
              radii: {
                x: difference(bulge, wall),
                y: difference(middle, wall),
              },
              from: -90,
              to: 90,
            },
          ],
          depth: wall,
        },
      })),
      {
        id: "latch",
        color: colors.latch,
        surface: "plastic",
        shape: {
          type: "box",
          width: quantity<Dimension>("latchWidth"),
          height: quantity<Dimension>("latchHeight"),
          depth: sum(latchDepth, sunk),
        },
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: quantity<Dimension>("mountHeight") },
          turn: { y: -90 },
        },
        child: { part: "shell" },
      },
      {
        parent: { part: "shell", offset: { x: front, y: middle } },
        child: { part: "door" },
      },
      ...ENDS.flatMap(({ name, sign }) => {
        const offset = { z: scaled(sign, difference(width, wall)) };
        return [
          { parent: { part: "shell", offset }, child: { part: `end-${name}` } },
          { parent: { part: "door", offset }, child: { part: `cheek-${name}` } },
        ];
      }),
      {
        // The latch sits in the door's wall and shows its own depth of it.
        parent: {
          part: "door",
          offset: { x: difference(bulge, sunk) },
          turn: { y: 90 },
        },
        child: { part: "latch", align: { z: "min" } },
      },
    ],
    fits: [{ parts: ["door", "latch"], depth: sunk }],
    joints: [
      {
        id: "doorHinge",
        kind: "hinge",
        at: {
          ...model,
          part: "door",
          offset: { y: middle },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: -1, z: 0 } },
        },
        travel: quantity<Dimension>("doorTravel"),
        carries: ["door", "cheek-left", "cheek-right"],
        rides: null,
      },
      {
        id: "latch",
        kind: "slider",
        axis: PRESSED,
        at: {
          part: "latch",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: quantity<Dimension>("latchTravel"),
        carries: ["latch"],
        rides: "doorHinge",
      },
    ],
    sites: touching([
      {
        id: "mouth",
        at: {
          ...model,
          part: "shell",
          offset: { y: wall, z: front },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: innerWidth,
        height: innerHeight,
      },
      {
        id: "shelfSurface",
        // The level floor in front of the rounded rear corner.
        at: {
          ...model,
          part: "shell",
          offset: { y: wall, z: scaled(0.5, corner) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: innerWidth,
        depth: difference(depth, corner),
      },
    ]),
    rig: {
      couplings: [
        shutUntil<Dimension>(
          "doorHinge",
          "latch",
          scaled(build.release, quantity<Dimension>("latchTravel")),
        ),
      ],
    },
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
