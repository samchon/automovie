import type {
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypeFloorCushion as FloorCushion } from "../../../models/furniture/AutoMovieArchetypeFloorCushion";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { heft } from "../mechanism/heft";
import { ledgeContact } from "../mechanism/ledgeContact";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { seatContact } from "../mechanism/seatContact";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";

type Dimension = Exclude<FloorCushion.Dimension, "mass" | "seam">;
type Size = Readonly<Record<Dimension, PartMeasure>>;

/** Declare a zabuton, a pouf or a slumped bean bag with its back bolster. */
export function declareFloorCushionPart(
  params: FloorCushion.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    kind = "zabuton",
    slump = FloorCushion.SLUMP,
    sink,
    build: own,
    mass,
    squeeze,
    drawings,
    ...stated
  } = params;
  const build = { ...FloorCushion.BUILD, ...own };
  const { mass: usual, ...reference } = FloorCushion.REFERENCE[kind];
  const size: Size = sized<Dimension>(reference, stated);
  const members =
    kind === "zabuton"
      ? zabuton(size, build.pinch, squeeze)
      : kind === "pouf"
        ? pouf(size, build.handleFree, squeeze)
        : beanBag(size, build.handleFree, slump, sink, squeeze);
  return declareMechanismPart({ members, totalKg: mass ?? usual, drawings });
}

type Members = Readonly<Record<string, IPartMember>> & Readonly<{ body: IPartMember }>;

function zabuton(
  { width, length, thickness }: Size,
  pinch: number,
  squeeze: IAutoMovieModelYieldSqueeze | undefined,
): Members {
  const middle: PartMeasure = times(0.5, thickness);
  return {
    body: {
      solids: {
        cushion: {
          ...boxSolid("polyester", [width, thickness, length], [0, middle, 0], heft(1)),
          ...(squeeze === undefined ? {} : { yields: squeeze }),
        },
      },
      sites: {
        seat: seatContact(
          [times(0.5, width), times(0.5, length)],
          [0, thickness, times(0.25, length)],
        ),
        edgeGrip: ledgeContact(
          times(0.5, length),
          thickness,
          [times(pinch, width), middle, 0],
          facing("+x", "+z"),
        ),
      },
    },
  };
}

function pouf(
  size: Size,
  free: number,
  squeeze: IAutoMovieModelYieldSqueeze | undefined,
): Members {
  const { height, edgeRadius } = size;
  const radius: PartMeasure = times(0.5, size.diameter);
  const flat: PartMeasure = minus(radius, edgeRadius);
  const handle = carryHandle(size, times(0.5, height), free);
  const round = { radius: edgeRadius };
  return {
    body: {
      solids: {
        cushion: {
          material: "polyurethaneFoam",
          at: [0, 0, 0],
          shape: {
            type: "tube",
            stations: [
              { y: 0, outer: radius, round },
              { y: height, outer: radius, round },
            ],
          },
          ...heft(20),
          ...(squeeze === undefined ? {} : { yields: squeeze }),
        },
        ...handle.solids,
      },
      sites: {
        seat: seatContact([times(2, flat), times(2, flat)], [0, height, flat]),
        edgeGrip: handle.site,
      },
    },
  };
}

/**
 * A bag that is widest at its belly, whose crown and round bolster go down under a sitter.
 *
 * The bolster lies across the rear of the crown, and half of its stated height is over the seat.
 */
function beanBag(
  size: Size,
  free: number,
  slump: readonly FloorCushion.ISlump[],
  sink: PartMeasure | undefined,
  squeeze: IAutoMovieModelYieldSqueeze | undefined,
): Members {
  const { height } = size;
  const radius: PartMeasure = times(0.5, size.diameter);
  const widest: number = Math.max(...slump.map(({ out }) => out));
  const belly: number = slump.findIndex(({ out }) => out === widest);
  const brim: PartMeasure = times(slump.at(-1)!.out, radius);
  const roll: PartMeasure = times(0.5, size.bolsterDepth);
  const axis: PartPoint = [
    0,
    minus(plus(height, times(0.5, size.bolsterHeight)), roll),
    minus(roll, radius),
  ];
  const bag = (outline: readonly FloorCushion.ISlump[], kg: number): IPartSolid => ({
    material: "polyester",
    at: [0, 0, 0],
    shape: {
      type: "tube",
      stations: outline.map(({ up, out }) => ({ y: times(up, height), outer: times(out, radius) })),
    },
    ...heft(kg),
  });
  const soft = { radius: times(0.5, roll) };
  const handle = carryHandle(size, times(slump[belly]!.up, height), free);
  const solids: Readonly<Record<string, IPartSolid>> = {
    crown: {
      ...bag(slump.slice(belly), 3),
      ...(squeeze === undefined ? {} : { yields: squeeze }),
    },
    bolster: {
      material: "polyester",
      at: [times(-1, brim), axis[1], axis[2]],
      turn: facing("+x"),
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: roll, round: soft },
          { y: times(2, brim), outer: roll, round: soft },
        ],
      },
      ...heft(1),
    },
  };
  const sites: Readonly<Record<string, IPartContact>> = {
    seat: seatContact(
      [times(2, brim), minus(plus(brim, radius), size.bolsterDepth)],
      [0, height, brim],
    ),
    backBolster: padContact(
      [brim, roll],
      [0, axis[1], plus(axis[2], roll)],
      facing("+z"),
    ),
  };
  const body: IPartMember = {
    solids: { belly: bag(slump.slice(0, belly + 1), 3), ...handle.solids },
    sites: { edgeGrip: handle.site },
  };
  return sink === undefined
    ? { body: { solids: { ...body.solids, ...solids }, sites: { ...body.sites, ...sites } } }
    : {
        body,
        bolsterSink: {
          joint: { type: "slide", at: [0, height, 0], turn: facing("-y", "+z"), range: [0, sink] },
          solids,
          sites,
        },
      };
}

/** A padded bow at the `+X` side, both of its ends sewn into the cover. */
function carryHandle(
  size: Size,
  y: PartMeasure,
  free: number,
): Readonly<{ solids: Readonly<Record<string, IPartSolid>>; site: IPartContact }> {
  const radius: PartMeasure = times(0.5, size.diameter);
  const thick: PartMeasure = times(0.5, size.handleThickness);
  const out: PartMeasure = minus(plus(radius, size.handleReach), thick);
  const sewn: PartMeasure = times(0.9, radius);
  const end: PartMeasure = times(0.5 * free, size.handleSpan);
  const root: PartMeasure = times(0.5, size.handleSpan);
  const bar = (from: PartPoint, to: PartPoint): IPartSolid =>
    barSolid("polyester", [thick, 0], from, to, heft(0.05));
  return {
    solids: {
      handle: bar([out, y, times(-1, end)], [out, y, end]),
      handleFore: bar([sewn, y, root], [out, y, end]),
      handleRear: bar([sewn, y, times(-1, root)], [out, y, times(-1, end)]),
    },
    site: gripContact(times(2, end), thick, [out, y, 0], facing("+x", "+z")),
  };
}
