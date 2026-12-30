import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeWashingMachine } from "../../models/architecture/interior/AutoMovieArchetypeWashingMachine";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import type { ApplianceDimension } from "./ApplianceDimension";
import { DRUM_SIDES } from "./DRUM_SIDES";
import { WASHER_BUILD } from "./WASHER_BUILD";
import { WASHER_COLORS } from "./WASHER_COLORS";
import { drawAppliance } from "./drawAppliance";
import { drumLaws } from "./drumLaws";

/**
 * A front-loading washing machine with a hinged round door, a hollow drum that
 * turns in its tub and a worktop.
 */
export function createWashingMachineArchetype(
  params: AutoMovieArchetypeWashingMachine.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWashingMachine.Affordance,
  ApplianceDimension
> {
  const height = { dimension: "height" } as const;
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const mass = { dimension: "mass" } as const;
  const {
    panel,
    door,
    swing,
    lip,
    sheet,
    gap,
    shaft,
    handle,
    dial,
  } = {
    ...WASHER_BUILD,
    ...params.build,
  };
  const colors = { ...WASHER_COLORS, ...params.colors };
  const diameter = { dimension: "door" } as const;
  const half = (dimension: "height" | "width" | "depth", side: number) =>
    ({ operator: "*", left: scaled<never>(0.5, side), right: { dimension } } as const);
  const radius = { operator: "/", left: diameter, right: 2 } as const;
  const free = { operator: "-", left: radius, right: handle.inset } as const;
  const drumFlat = { dimension: "drumFlat" } as const;
  const drumDepth = { dimension: "drumDepth" } as const;
  const lipRadius = { dimension: "lipRadius" } as const;
  const clear = { operator: "*", left: 2, right: lipRadius } as const;
  // The drum with its back and the room before and behind it.
  const well = {
    operator: "+",
    left: drumDepth,
    right: sum<ApplianceDimension>(sheet, scaled<ApplianceDimension>(2, gap)),
  } as const;
  const back = {
    operator: "-",
    left: { operator: "-", left: depth, right: sum<ApplianceDimension>(door, lip) },
    right: well,
  } as const;
  const draw = drawAppliance("washingMachine", params, seed);
  const shell = { dimension: "drumShell" } as const;
  const tub = { operator: "+", left: { dimension: "drumCorner" }, right: gap } as const;
  const hole = {
    operator: "-",
    left: { operator: "-", left: half("height", 1), right: radius },
    right: panel,
  } as const;
  const seat = { operator: "-", left: hole, right: drumFlat } as const;
  const grip = scaled<ApplianceDimension>(0.5, handle.length);
  const dialY = scaled<ApplianceDimension>(-0.5, panel);
  // The dial's root on the panel, halfway up it.
  const knob = {
    part: "lip",
    align: { x: "max", y: "max", z: "max" },
  } as const;
  // The lip's opening, round the hole's centre, at its front and back faces.
  const mouth = {
    part: "lip",
    align: { z: "max" },
    offset: { y: hole },
  } as const;
  const entry = {
    part: "lip",
    align: { z: "min" },
    offset: { y: hole },
  } as const;
  // The door's front face, its centre on the opening's axis.
  const face = {
    part: "door-ring",
    align: { y: "max" },
    axes: "model",
  } as const;
  const left = half("width", -1);
  const right = half("width", 1);
  const front: readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, ApplianceDimension>[] = [
    { x: left, y: half("height", -1) },
    { x: right, y: half("height", -1) },
    { x: right, y: half("height", 1) },
    { x: left, y: half("height", 1) },
  ];
  // A flat lies underneath at rest, which carries a folded bundle.
  const octagon = (
    flat: typeof drumFlat | typeof shell,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, ApplianceDimension>[] => [
    {
      center: { x: 0, y: 0 },
      radii: { x: flat, y: flat },
      from: { dimension: "drumHalfAngle" },
      to: sum<ApplianceDimension>(360, { dimension: "drumHalfAngle" }),
      segments: DRUM_SIDES,
      touch: "face",
    },
  ];
  const rear = half("depth", -1);
  const forward = half("depth", 1);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "appliance",
    name: "washing machine",
    draw: {
      ...draw,
      laws: drumLaws(sheet),
    },
    parts: [
      {
        id: "body-back",
        shape: { type: "box", width, height, depth: back },
        color: colors.body,
      },
      {
        id: "tub",
        shape: {
          type: "extrusion",
          outer: front,
          holes: [
            [
              {
                center: { x: 0, y: hole },
                radii: { x: tub, y: tub },
                from: 0,
                to: 360,
              },
            ],
          ],
          depth: well,
        },
        color: colors.body,
      },
      {
        id: "drum",
        shape: {
          type: "extrusion",
          outer: octagon(shell),
          holes: [octagon(drumFlat)],
          depth: drumDepth,
        },
        color: colors.metal,
      },
      {
        id: "drum-back",
        shape: {
          type: "extrusion",
          outer: octagon(shell),
          depth: sheet,
        },
        color: colors.metal,
      },
      {
        id: "drum-shaft",
        shape: {
          type: "strut",
          radius: shaft,
          from: { part: "drum-back", align: { z: "min" } },
          to: {
            part: "drum-back",
            align: { z: "min" },
            offset: { z: scaled<ApplianceDimension>(-1, gap) },
          },
        },
        color: colors.metal,
      },
      {
        id: "lip",
        shape: {
          type: "extrusion",
          outer: front,
          holes: [
            [
              {
                center: { x: 0, y: hole },
                radii: { x: lipRadius, y: lipRadius },
                from: 0,
                to: 360,
              },
            ],
          ],
          depth: lip,
        },
        color: colors.body,
      },
      {
        id: "door-ring",
        shape: {
          type: "strut",
          radius,
          from: mouth,
          to: { ...mouth, offset: { y: hole, z: door } },
        },
        color: colors.ring,
      },
      {
        id: "door-handle",
        shape: {
          type: "strut",
          radius: handle.radius,
          // Upright at the door's free edge, standing proud of its face.
          from: {
            ...face,
            offset: { x: free, y: scaled(-1, grip), z: handle.radius },
          },
          to: {
            ...face,
            offset: { x: free, y: grip, z: handle.radius },
          },
        },
        color: colors.dark,
      },
      {
        id: "dial",
        shape: {
          type: "strut",
          radius: dial.radius,
          from: { ...knob, offset: { x: scaled<ApplianceDimension>(-1, dial.inset), y: dialY } },
          to: {
            ...knob,
            offset: { x: scaled<ApplianceDimension>(-1, dial.inset), y: dialY, z: dial.length },
          },
        },
        color: colors.metal,
      },
      {
        // The pointer on the dial's face, up at rest.
        id: "dial-mark",
        shape: {
          type: "box",
          width: scaled<ApplianceDimension>(dial.mark.width, dial.radius),
          height: scaled<ApplianceDimension>(dial.mark.height, dial.radius),
          depth: dial.mark.depth,
        },
        color: colors.dark,
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "body-back", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "body-back", align: { z: "max" } },
        child: { part: "tub", align: { z: "min" } },
      },
      {
        parent: { part: "tub", align: { z: "max" } },
        child: { part: "lip", align: { z: "min" } },
      },
      {
        parent: { ...entry, offset: { y: hole, z: scaled<ApplianceDimension>(-1, gap) } },
        child: { part: "drum", align: { z: "max" } },
      },
      {
        parent: {
          ...knob,
          offset: {
            x: scaled<ApplianceDimension>(-1, dial.inset),
            // The mark ends at the dial's rim.
            y: sum<ApplianceDimension>(dialY, scaled<ApplianceDimension>(
              difference<ApplianceDimension>(1, scaled<ApplianceDimension>(0.5, dial.mark.height)),
              dial.radius,
            )),
            z: dial.length,
          },
        },
        child: { part: "dial-mark", align: { z: "min" } },
      },
      {
        parent: { part: "drum", align: { z: "min" } },
        child: { part: "drum-back", align: { z: "max" } },
      },
    ],
    joints: [
      {
        id: "door",
        kind: "hinge",
        // On the door's `-X` edge at its front face, a door's thickness
        // ahead of the opening.
        at: {
          ...mouth,
          offset: { x: { operator: "*", left: -1, right: radius }, y: hole, z: door },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        carries: ["door-ring", "door-handle"],
        travel: swing,
      },
      {
        id: "dial",
        kind: "hinge",
        label: "knob",
        at: {
          ...knob,
          offset: { x: scaled<ApplianceDimension>(-1, dial.inset), y: dialY, z: dial.length },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: dial.turn,
        reverse: dial.turn,
        carries: ["dial", "dial-mark"],
        rides: null,
      },
      {
        // The motor turns it either way without end.
        id: "drum",
        kind: "hinge",
        endless: true,
        at: {
          ...entry,
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        radius: drumFlat,
        carries: ["drum", "drum-back", "drum-shaft"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "doorGrip",
        symmetry: "round",
        at: {
          part: "door-handle",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        length: handle.length,
        aperture: scaled<ApplianceDimension>(2, handle.radius),
      },
      {
        id: "drumAperture",
        at: { ...mouth, facing: { out: { x: 0, y: 0, z: 1 } } },
        width: clear,
        height: clear,
      },
      {
        id: "loadMouth",
        at: mouth,
      },
      {
        id: "drumEntry",
        at: entry,
      },
      {
        id: "drumSeat",
        // On the drum's floor, below the opening's centre. It stays there while
        // the drum turns.
        at: { ...entry, offset: { y: seat, z: scaled<ApplianceDimension>(-1, gap) } },
      },
      {
        id: "top",
        at: { part: null, offset: { y: height, z: forward } },
        extent: [
          { x: left, y: 0, z: rear },
          { x: right, y: 0, z: rear },
          { x: right, y: 0, z: forward },
          { x: left, y: 0, z: forward },
        ],
      },
    ]),
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
