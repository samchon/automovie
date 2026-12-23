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
import { sheetOf } from "../yielding-parts/sheetOf";
import { FACE_MASK_UNITS } from "./FACE_MASK_UNITS";

type Dimension = AutoMovieArchetypeFaceMask.Dimension;
type Affordance = AutoMovieArchetypeFaceMask.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
type Amount = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Point = IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, Dimension>;
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;

const BLUE: string = "#8fc4d8";
const CLOTH: string = "#4b5563";
const CUP: string = "#eef0ee";
const LOOP: string = "#f4f4f2";

/**
 * Where a cup's nose wire lies, seen from the middle of its rim: how far it leans
 * from straight up toward the front, and its places to each side, degrees. An
 * authored shape.
 */
const WIRE_LEAN: number = 26;
const WIRE_PLACES = [25, 12.5, 0, -12.5, -25] as const;

/** A mask whose inner face is the plane Z zero and whose chin edge is at Y zero. */
export function createFaceMaskArchetype(
  params: AutoMovieArchetypeFaceMask.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind, location, id, sheet, ...fixed } = params;
  const limp = sheetOf(sheet, "x", ["earLoopLeft", "earLoopRight", "noseBridge"]);
  const width = quantity("width");
  const height = quantity("height");
  const depth = quantity("depth");
  const thickness = quantity("thickness");
  const loopReach = quantity("loopReach");
  const halfWidth = scaled(0.5, width);
  const west = scaled(-1, halfWidth);
  const halfHeight = scaled(0.5, height);
  const lowerQuarter = scaled(0.25, height);
  const upperQuarter = scaled(0.75, height);
  const middle = scaled(0.5, sum(depth, thickness));
  const wire = scaled(0.25, thickness);
  const cup: boolean = kind === "respirator";
  /** Round bars from each place to the next, numbered from 1. */
  const bars = (
    id: string,
    radius: Amount,
    color: string,
    places: readonly Anchor[],
    density?: number,
  ): Node<IAutoMovieModelElement>[] =>
    places.slice(1).map((to, index) => ({
      id: `${id}-${index + 1}`,
      shape: { type: "strut", radius, round: true, from: places[index]!, to },
      color,
      density,
    }));
  // A cup's rim is an oval, narrower where the loops leave it.
  const loop = (id: string, sign: 1 | -1): Node<IAutoMovieModelElement>[] => {
    const side = scaled(0.5 * sign, width);
    const root = (y: Amount): Anchor =>
      cup
        ? {
            part: "shell",
            cast: {
              from: { part: null, offset: { y, z: wire } },
              toward: { x: sign, y: 0, z: 0 },
              stop: "exit",
            },
          }
        : { part: null, offset: { x: side, y } };
    const back = (y: Amount): Anchor => ({
      part: null,
      offset: { x: side, y, z: scaled(-1, loopReach) },
    });
    // Authored: elastic cord against the filter and the wire.
    return bars(
      id,
      wire,
      LOOP,
      [root(upperQuarter), back(upperQuarter), back(lowerQuarter), root(lowerQuarter)],
      0.3,
    );
  };
  /** The place on the shell's front straight behind a point before the mask. */
  const onFront = (x: Amount, y: Amount): Anchor => ({
    part: "shell",
    cast: {
      from: { part: null, offset: { x, y, z: scaled(2, depth) } },
      toward: { x: 0, y: 0, z: -1 },
    },
  });
  // The front of the sheet at one height, from cheek to cheek. A cloth mask has
  // a seam down its middle, a surgical one a flat front.
  const front = (y: Amount, z: Amount, cheek: Amount): readonly Point[] => [
    { x: west, y, z: cheek },
    ...(kind === "cloth"
      ? [{ x: 0, y, z }]
      : [
          { x: scaled(-0.25, width), y, z },
          { x: scaled(0.25, width), y, z },
        ]),
    { x: halfWidth, y, z: cheek },
  ];
  const levels: readonly (readonly [Amount, Amount])[] = [
    [0, kind === "cloth" ? middle : thickness],
    [halfHeight, depth],
    [height, kind === "cloth" ? middle : thickness],
  ];
  const pleat = (id: string, y: Amount): Node<IAutoMovieModelElement>[] =>
    bars(
      id,
      scaled(0.5, thickness),
      "#6ea9c2",
      [-0.49, -0.25, 0.25, 0.49].map((share) => onFront(scaled(share, width), y)),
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
            latitudes: 6,
            longitudes: 24,
          },
          color: CUP,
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
          color: kind === "cloth" ? CLOTH : BLUE,
          surface: "fabric",
          ...limp,
        },
        ...(kind === "pleatedSurgical"
          ? [
              ...pleat("pleatLower", lowerQuarter),
              ...pleat("pleatMiddle", halfHeight),
              ...pleat("pleatUpper", upperQuarter),
            ]
          : []),
      ];
  // The wire lies on the shell, along the top edge or round a cup above its rim.
  const wirePlaces: readonly Anchor[] = (
    cup
      ? WIRE_PLACES.map(
          (z): Anchor => ({
            part: "shell",
            cast: {
              from: {
                part: null,
                offset: { y: halfHeight },
                turn: { x: WIRE_LEAN, z },
              },
              stop: "exit",
            },
          }),
        )
      : [-0.25, 0, 0.25].map((share) =>
          onFront(scaled(share, width), difference(height, scaled(0.5, thickness))),
        )
  ).map((place): Anchor => ({ ...place, reach: { y: scaled(0.5, thickness) } }));
  const parts: Node<IAutoMovieModelElement>[] = [
    ...shell,
    ...bars("noseWire", scaled(0.5, thickness), "#cfd3d6", wirePlaces),
    ...loop("loopLeft", 1),
    ...loop("loopRight", -1),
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
    id: "earLoopLeft" | "earLoopRight",
    x: Amount,
    out: -1 | 1,
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id,
    kind: "handle",
    symmetry: "none",
    at: {
      part: null,
      offset: { x, y: halfHeight, z: scaled(-1, loopReach) },
      facing: { out: { x: out, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
    },
    grip: "precision",
    aperture: scaled(2, wire),
    length: halfHeight,
  });
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "wear",
      kind: "socket",
      at: {
        part: null,
        offset: { y: halfHeight },
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
      },
    },
    {
      id: "chinRestWear",
      kind: "socket",
      at: {
        part: null,
        offset: { y: height },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
    },
    handle("earLoopLeft", halfWidth, 1),
    handle("earLoopRight", west, -1),
    {
      id: "noseBridge",
      kind: "handle",
      symmetry: "half",
      at: {
        // The wire's middle, where the bars of its two halves meet.
        part: `noseWire-${(wirePlaces.length - 1) / 2}`,
        align: { y: "max" },
        axes: "model",
        offset: { z: scaled(0.5, thickness) },
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
      grip: "precision",
      aperture: scaled(2, thickness),
      length: scaled(0.25, width),
    },
    {
      id: "chinEdge",
      kind: "handle",
      symmetry: "half",
      at: {
        part: null,
        offset: {
          z: kind === "cloth"
            ? difference(middle, scaled(0.5, thickness))
            : scaled(0.5, thickness),
        },
        facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      grip: "precision",
      aperture: thickness,
      length: scaled(0.25, width),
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
          reason: "The front stands farther than the cloth is thick.",
        },
      ],
    },
    parts,
    connections,
    sites,
    physics: { mass: quantity("mass"), material: "fabric", acoustic: "soft" },
  };
}
