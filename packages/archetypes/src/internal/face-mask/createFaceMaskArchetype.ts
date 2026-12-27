import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeFaceMask } from "../../models/props/equipment/AutoMovieArchetypeFaceMask";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { cordOf } from "../yielding-parts/cordOf";
import { sheetOf } from "../yielding-parts/sheetOf";
import { FACE_MASK_BUILD } from "./FACE_MASK_BUILD";
import { FACE_MASK_COLORS } from "./FACE_MASK_COLORS";
import { FACE_MASK_FORMS } from "./FACE_MASK_FORMS";
import { FACE_MASK_UNITS } from "./FACE_MASK_UNITS";

type Dimension = AutoMovieArchetypeFaceMask.Dimension;
type Affordance = AutoMovieArchetypeFaceMask.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
type Amount = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Point = IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, Dimension>;
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;

/** Where each ear loop is fast to the shell, its upper root first. */
const ROOTS = {
  loopLeft: ["leftLoopUpper", "leftLoopLower"],
  loopRight: ["rightLoopUpper", "rightLoopLower"],
} as const;

/** Places along a cup's nose wire, shares of its spread to each side. */
const WIRE_PLACES = [1, 0.5, 0, -0.5, -1] as const;

/**
 * A mask whose inner face is the plane Z zero and whose chin edge is at Y zero.
 *
 * With their `elastic` measured the ear loops are limp cords, fast to the shell at their
 * two roots. Without, they are stiff.
 */
export function createFaceMaskArchetype(
  params: AutoMovieArchetypeFaceMask.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const {
    kind,
    location,
    id,
    sheet,
    elastic,
    form = FACE_MASK_FORMS[kind ?? "cloth"],
    colors: chosen,
    build,
    ...fixed
  } = params;
  const {
    cord,
    cordDensity,
    loops,
    pleats,
    pleatSpan,
    pleatWidth,
    ends,
    bridge,
    front: level,
    chin,
    wire,
  } = {
    ...FACE_MASK_BUILD,
    ...build,
  };
  const colors = { ...FACE_MASK_COLORS[kind ?? "cloth"], ...chosen };
  const limp = sheetOf(
    sheet,
    "x",
    [...Object.values(ROOTS).flat(), "noseBridge"],
    form.shell !== "cup" && form.pleated
      ? {
          carries: ["pleatLower", "pleatMiddle", "pleatUpper"].flatMap(
            (pleat) => [1, 2, 3].map((bar) => `${pleat}-${bar}`),
          ),
        }
      : undefined,
  );
  const width = quantity("width");
  const height = quantity("height");
  const depth = quantity("depth");
  const thickness = quantity("thickness");
  const loopReach = quantity("loopReach");
  const halfWidth = scaled(0.5, width);
  const west = scaled(-1, halfWidth);
  const halfHeight = scaled(0.5, height);
  const lower = scaled(loops.lower, height);
  const upper = scaled(loops.upper, height);
  const middle = scaled(ends, sum(depth, thickness));
  const wireRadius = scaled(0.5 * wire.width, thickness);
  const cup: boolean = form.shell === "cup";
  const seamed: boolean = form.shell === "seamed";
  /** Round bars from each place to the next, numbered from 1. */
  const bars = (
    id: string,
    radius: Amount,
    color: string,
    places: readonly Anchor[],
  ): Node<IAutoMovieModelElement>[] =>
    places.slice(1).map((to, index) => ({
      id: `${id}-${index + 1}`,
      shape: { type: "strut", radius, round: true, from: places[index]!, to },
      color,
    }));
  // A cup's rim is an oval, narrower where the loops leave it.
  function spread(share: number): number {
    if (!cup) return 0.5;
    const ordinate: number = 2 * share - 1;
    return 0.5 * Math.sqrt(1 - ordinate * ordinate);
  }
  const high: number = spread(loops.upper);
  const low: number = spread(loops.lower);
  function roots(sign: 1 | -1): readonly [Point, Point] {
    return [
      { x: scaled(sign * high, width), y: upper, z: 0 },
      { x: scaled(sign * low, width), y: lower, z: 0 },
    ];
  }
  const endsOf: Record<keyof typeof ROOTS, readonly [Point, Point]> = {
    loopLeft: roots(1),
    loopRight: roots(-1),
  };
  const loop = (
    id: "loopLeft" | "loopRight",
    sign: 1 | -1,
  ): Node<IAutoMovieModelElement> => {
    const back = (y: Amount): Point => ({
      x: scaled(0.5 * sign, width),
      y,
      z: scaled(-1, loopReach),
    });
    return {
      id,
      shape: {
        type: "path",
        radius: cord,
        round: true,
        points: [endsOf[id][0], back(upper), back(lower), endsOf[id][1]],
      },
      color: colors.loops,
      density: cordDensity,
      ...cordOf(elastic, ROOTS[id]),
    };
  };
  /** The place on the shell's front straight behind a point before the mask. */
  const onFront = (x: Amount, y: Amount): Anchor => ({
    part: "shell",
    cast: {
      from: { part: null, offset: { x, y, z: scaled(2, depth) } },
      toward: { x: 0, y: 0, z: -1 },
    },
  });
  // The front of the sheet at one height, from cheek to cheek, with a seam down
  // its middle or a flat front.
  const front = (y: Amount, z: Amount, cheek: Amount): readonly Point[] => [
    { x: west, y, z: cheek },
    ...(seamed
      ? [{ x: 0, y, z }]
      : [
          { x: scaled(-0.5 * level, width), y, z },
          { x: scaled(0.5 * level, width), y, z },
        ]),
    { x: halfWidth, y, z: cheek },
  ];
  const levels: readonly (readonly [Amount, Amount])[] = [
    [0, seamed ? middle : thickness],
    [halfHeight, depth],
    [height, seamed ? middle : thickness],
  ];
  const pleat = (id: string, y: Amount): Node<IAutoMovieModelElement>[] =>
    bars(
      id,
      scaled(0.5 * pleatWidth, thickness),
      colors.pleats,
      [-pleatSpan, -level, level, pleatSpan].map((share) =>
        onFront(scaled(0.5 * share, width), y),
      ),
    );
  const shell: Node<IAutoMovieModelElement>[] = cup
    ? [
        {
          id: "shell",
          shape: {
            type: "dome",
            radii: { x: halfWidth, y: depth, z: halfHeight },
            wall: thickness,
            latitude: { from: 0, to: 90 },
          },
          color: colors.shell,
          surface: "fabric",
          ...limp,
        },
      ]
    : [
        {
          id: "shell",
          shape: {
            type: "loft",
            outer: levels.map(([y, z]) => front(y, z, thickness)),
            inner: levels.map(([y, z]) => front(y, difference(z, thickness), 0)),
          },
          color: colors.shell,
          surface: "fabric",
          ...limp,
        },
        ...(form.shell !== "cup" && form.pleated
          ? [
              ...pleat("pleatLower", scaled(pleats.lower, height)),
              ...pleat("pleatMiddle", scaled(pleats.middle, height)),
              ...pleat("pleatUpper", scaled(pleats.upper, height)),
            ]
          : []),
      ];
  // The wire lies on the shell, along the top edge or round a cup above its rim.
  const wirePlaces: readonly Anchor[] = (
    cup
      ? WIRE_PLACES.map(
          (share): Anchor => ({
            part: "shell",
            cast: {
              from: {
                part: null,
                offset: { y: halfHeight },
                turn: { x: wire.lean, z: share * wire.spread },
              },
              stop: "exit",
            },
          }),
        )
      : [-0.5 * bridge, 0, 0.5 * bridge].map((share) =>
          onFront(scaled(share, width), difference(height, wireRadius)),
        )
  ).map((place): Anchor => ({ ...place, reach: { y: wireRadius } }));
  const parts: Node<IAutoMovieModelElement>[] = [
    ...shell,
    ...bars("noseWire", wireRadius, colors.wire, wirePlaces),
    loop("loopLeft", 1),
    loop("loopRight", -1),
  ];
  const connections: Node<IAutoMovieModelConnection>[] = cup
    ? [
        {
          parent: { part: null, offset: { y: halfHeight }, turn: { x: 90 } },
          child: { part: "shell" },
        },
      ]
    : [];
  const handle = (
    id: "leftEarLoop" | "rightEarLoop",
    x: Amount,
    out: -1 | 1,
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id,
    symmetry: "none",
    at: {
      part: out > 0 ? "loopLeft" : "loopRight",
      offset: { x, y: scaled(0.5, sum(lower, upper)), z: scaled(-1, loopReach) },
      facing: { out: { x: out, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
    },
    aperture: 2 * cord,
    length: difference(upper, lower),
  });
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "wear",
      at: {
        part: null,
        offset: { y: halfHeight },
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
      },
    },
    {
      id: "topEdge",
      at: {
        part: null,
        offset: { y: height },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
    },
    handle("leftEarLoop", halfWidth, 1),
    handle("rightEarLoop", west, -1),
    ...(["loopLeft", "loopRight"] as const).flatMap((
      loopId: keyof typeof ROOTS,
    ): Node<IAutoMovieModelSite<Affordance>>[] =>
      ROOTS[loopId].map(
        (
          id: Affordance,
          index: number,
        ): Node<IAutoMovieModelSite<Affordance>> => ({
          id,
          at: {
            part: null,
            offset: endsOf[loopId][index]!,
            facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
          },
        }),
      ),
    ),
    {
      id: "noseBridge",
      symmetry: "half",
      at: {
        // The wire's middle, where the bars of its two halves meet.
        part: `noseWire-${(wirePlaces.length - 1) / 2}`,
        align: { y: "max" },
        axes: "model",
        offset: { z: wireRadius },
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
      aperture: scaled(1 + wire.width, thickness),
      length: scaled(0.5 * bridge, width),
    },
    {
      id: "chinEdge",
      symmetry: "half",
      at: {
        part: null,
        offset: {
          z: seamed
            ? difference(middle, scaled(0.5, thickness))
            : scaled(0.5, thickness),
        },
        facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      aperture: thickness,
      length: scaled(chin, width),
    },
  ];
  return {
    type: "model",
    location,
    id: id ?? "faceMask",
    name: "face mask",
    draw: {
      family: "faceMask",
      units: FACE_MASK_UNITS,
      seed,
      fixed,
      limits: authoredLimits(FACE_MASK_UNITS, {
        width: "A mask has a width.",
        height: "A mask has a height.",
        depth: "A mask stands off the face.",
        thickness: "The cloth has a thickness.",
        loopReach: "An ear loop reaches back from the mask.",
        mass: "A weighed mask.",
      }),
      constraints: [
        {
          terms: { depth: 1, thickness: -1 },
          minimum: 0,
          reason: "The mask is a cup with a wall as thick as its cloth.",
        },
      ],
    },
    parts,
    // The pleats, the wire and the loops are sewn to the shell along their middles.
    fits: [
      { parts: shell.map(({ id: part }) => part), depth: scaled(0.5 * pleatWidth, thickness) },
      { parts: ["shell", ...wirePlaces.slice(1).map((_, index) => `noseWire-${index + 1}`)], depth: wireRadius },
      { parts: ["shell", "loopLeft", "loopRight"], depth: cord },
    ],
    connections,
    sites: touching(sites),
    rig: {
      symmetries: sidesAlike([
        ["leftEarLoop", "rightEarLoop"],
        ["leftLoopUpper", "rightLoopUpper"],
        ["leftLoopLower", "rightLoopLower"],
        // A limp loop is a body of its own.
        ...(elastic === undefined ? [] : [["loopLeft", "loopRight"] as const]),
      ]),
    },
    physics: { mass: quantity("mass"), material: "fabric", acoustic: "soft" },
  };
}
