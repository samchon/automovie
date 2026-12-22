import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeFryingPan } from "../../models/props/household/AutoMovieArchetypeFryingPan";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { FRYING_PAN_BANDS } from "./FRYING_PAN_BANDS";
import { FRYING_PAN_UNITS } from "./FRYING_PAN_UNITS";

type Dimension = AutoMovieArchetypeFryingPan.Dimension;
type Affordance = AutoMovieArchetypeFryingPan.Affordance;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Anchor = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelAnchor,
  Dimension
>;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const ALUMINIUM: string = "#8a9096";
const HANDLE: string = "#3a2a1e";
const HELPER: string = "#5b5f63";

/** The share of the long handle that its metal tang takes. */
const TANG: number = 0.18;

/**
 * A sloped skillet. Its long handle stands on a tang behind a bracket on the
 * wall; both ends of the optional helper loop run into the wall opposite.
 */
export function createFryingPanArchetype(
  params: AutoMovieArchetypeFryingPan.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { location, id, helperHandle, ...dimensions } = params;
  const diameter = quantity<Dimension>("diameter");
  const depth = quantity<Dimension>("depth");
  const floorDiameter = quantity<Dimension>("floorDiameter");
  const wall = quantity<Dimension>("wallThickness");
  const handleLength = quantity<Dimension>("handleLength");
  const handleRise = quantity<Dimension>("handleRise");
  const handleWidth = quantity<Dimension>("handleWidth");
  const handleThickness = quantity<Dimension>("handleThickness");
  const helperLength = quantity<Dimension>("helperHandleLength");
  const helperWidth = quantity<Dimension>("helperHandleWidth");
  const helperThickness = quantity<Dimension>("helperHandleThickness");
  const rimRadius = scaled(0.5, diameter);
  const floorRadius = scaled(0.5, floorDiameter);
  const floorOuter = sum<Dimension>(floorRadius, wall);
  const rootHeight = scaled(0.6, depth);
  const rootPlace = difference<Dimension>(rimRadius, wall);
  const helperHeight = scaled(0.8, depth);
  const helperHalf = scaled(0.5, sum<Dimension>(helperWidth, helperThickness));
  const fixed: Partial<Record<Dimension, number>> = { ...dimensions };
  if (helperHandle !== undefined) {
    fixed.helperHandleLength = helperHandle.length;
    fixed.helperHandleWidth = helperHandle.width;
    fixed.helperHandleThickness = helperHandle.thickness;
  }
  // A place on the outside of the pan's wall, straight out from the bowl, or
  // this share of the wall's thickness inside it.
  const onWall = (
    x: Bind,
    y: Bind,
    toward: 1 | -1,
    inside: number,
  ): Anchor => ({
    part: "wall",
    cast: {
      from: { part: null, offset: { x, y } },
      toward: { x: 0, y: 0, z: toward },
      stop: "exit",
    },
    axes: "model",
    offset: { z: scaled(-inside * toward, wall) },
  });
  const alongHandle = (share: number): Anchor => ({
    part: null,
    offset: {
      y: sum(rootHeight, scaled(share, handleRise)),
      z: sum(rootPlace, scaled(share, handleLength)),
    },
  });
  const helperEnds = [
    { side: "Left", x: helperHalf },
    { side: "Right", x: scaled(-1, helperHalf) },
  ] as const;
  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "floor",
      shape: { type: "cylinder", radius: floorOuter, height: wall },
      color: ALUMINIUM,
      surface: "aluminium",
    },
    {
      id: "wall",
      shape: {
        type: "tube",
        segments: 48,
        stations: [
          { y: 0, outer: floorOuter, inner: floorRadius },
          { y: difference(depth, wall), outer: rimRadius, inner: rootPlace },
        ],
      },
      color: ALUMINIUM,
      surface: "aluminium",
    },
    {
      id: "handleBracket",
      shape: {
        type: "oval",
        across: scaled(0.5, handleWidth),
        along: scaled(0.8, wall),
        sides: 12,
        latitudes: 2,
        from: onWall(0, scaled(0.35, depth), 1, 0),
        to: onWall(0, scaled(0.85, depth), 1, 0),
      },
      color: HELPER,
      surface: "steel",
    },
    {
      id: "handleTang",
      shape: {
        type: "oval",
        across: scaled(0.3, handleWidth),
        along: scaled(0.22, handleThickness),
        sides: 12,
        latitudes: 2,
        from: onWall(0, rootHeight, 1, 0.3),
        to: alongHandle(TANG),
      },
      color: HELPER,
      surface: "steel",
    },
    {
      id: "handle",
      shape: {
        type: "oval",
        across: scaled(0.5, handleWidth),
        along: scaled(0.5, handleThickness),
        sides: 16,
        latitudes: 4,
        start: scaled(0.3, handleThickness),
        end: scaled(0.5, handleThickness),
        from: alongHandle(TANG),
        to: alongHandle(1),
      },
      color: HANDLE,
      surface: "wood",
    },
    ...(helperHandle !== undefined
      ? [
          {
            id: "helperHandle",
            shape: {
              type: "path",
              radius: scaled(0.5, helperThickness),
              round: true,
              points: [
                { x: scaled(-1, helperHalf), y: scaled(-1, helperLength), z: 0 },
                {
                  center: { x: 0, y: scaled(-1, helperHalf) },
                  radii: { x: helperHalf, y: helperHalf },
                  from: 180,
                  to: 0,
                  segments: 12,
                },
                { x: helperHalf, y: scaled(-1, helperLength), z: 0 },
              ],
            },
            color: HELPER,
            surface: "steel",
          } satisfies Node<IAutoMovieModelElement>,
          ...helperEnds.map(
            ({ side, x }): Node<IAutoMovieModelElement> => ({
              id: `helperFoot${side}`,
              shape: {
                type: "strut",
                radius: scaled(0.5, helperThickness),
                from: {
                  part: null,
                  offset: {
                    x,
                    y: helperHeight,
                    z: scaled(-1, rootPlace),
                  },
                },
                to: onWall(x, helperHeight, -1, 0.5),
              },
              color: HELPER,
              surface: "steel",
            }),
          ),
        ]
      : []),
  ];
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "handle",
      kind: "handle",
      symmetry: "half",
      at: {
        part: "handle",
        align: { y: "center" },
        axes: "model",
        facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
      },
      grip: "power",
      aperture: handleThickness,
      length: scaled(1 - TANG, handleLength),
    },
    ...(helperHandle !== undefined
      ? [
          {
            id: "helperHandle",
            kind: "handle",
            symmetry: "none",
            at: {
              part: "helperHandle",
              axes: "model",
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: 1, y: 0, z: 0 },
              },
            },
            grip: "hook",
            aperture: helperThickness,
            length: helperWidth,
          } satisfies Node<IAutoMovieModelSite<Affordance>>,
        ]
      : []),
    {
      id: "cookingSurface",
      kind: "surface",
      direction: "normal",
      at: { part: "floor", align: { y: "max" } },
      width: floorDiameter,
      depth: floorDiameter,
    },
    {
      id: "rim",
      kind: "surface",
      at: { part: "wall", align: { y: "max" } },
      width: diameter,
      depth: diameter,
    },
    {
      id: "tossPivot",
      kind: "bar",
      symmetry: "round",
      at: {
        part: "handle",
        align: { y: "center" },
        axes: "model",
        facing: {
          out: { x: 0, y: 1, z: 0 },
          along: { x: 1, y: 0, z: 0 },
        },
      },
      length: handleWidth,
    },
  ];
  const connections: Node<IAutoMovieModelConnection>[] = [
    { parent: { part: null }, child: { part: "floor", align: { y: "min" } } },
    {
      parent: { part: "floor", align: { y: "max" } },
      child: { part: "wall", align: { y: "min" } },
    },
    ...(helperHandle !== undefined
      ? [
          {
            parent: {
              part: null,
              offset: {
                y: helperHeight,
                z: difference<Dimension>(
                  difference(wall, helperLength),
                  rimRadius,
                ),
              },
            },
            child: { part: "helperHandle", turn: { x: 90 } },
          } satisfies Node<IAutoMovieModelConnection>,
        ]
      : []),
  ];
  return {
    type: "model",
    location,
    id: id ?? "fryingPan",
    name: "frying pan",
    draw: {
      family: "fryingPan",
      units: FRYING_PAN_UNITS,
      seed,
      fixed,
      bands: FRYING_PAN_BANDS,
      limits: authoredLimits(FRYING_PAN_UNITS, {
        diameter: "The round rim is the widest part of the bowl.",
        depth: "The wall rises from the floor to the rim.",
        floorDiameter: "The flat cooking floor is narrower than the rim.",
        wallThickness: "The pan wall and floor have one positive thickness.",
        handleLength: "The long handle reaches beyond the pan wall.",
        handleRise: "The long handle rises from its root on the wall.",
        handleWidth: "The handle bar has a positive width.",
        handleThickness: "The handle bar has a positive thickness.",
        mass: "The whole pan has a positive mass.",
        ...(helperHandle !== undefined
          ? {
              helperHandleLength: "The helper loop reaches beyond the pan wall.",
              helperHandleWidth: "The helper loop has a positive clear width.",
              helperHandleThickness:
                "The helper loop wire has a positive diameter.",
            }
          : {}),
      }),
      constraints: [
        {
          terms: { diameter: 1, floorDiameter: -1, wallThickness: -2 },
          minimum: 0,
          reason:
            "The sloped wall widens from the floor's outer edge to the rim.",
        },
        {
          terms: { depth: 0.35, wallThickness: -1 },
          minimum: 0,
          reason: "The handle's bracket lies on the wall above the floor.",
        },
        {
          terms: { handleLength: 1 - TANG },
          minimum: 0.1,
          reason: "A whole hand fits on the handle beyond its tang.",
        },
        ...(helperHandle !== undefined
          ? [
              {
                terms: {
                  helperHandleLength: 1,
                  helperHandleWidth: -0.5,
                  helperHandleThickness: -0.5,
                },
                minimum: 0,
                reason:
                  "The helper loop reaches at least the radius of its rounded end.",
              },
              {
                terms: {
                  floorDiameter: 0.5,
                  helperHandleWidth: -0.5,
                  helperHandleThickness: -1,
                },
                minimum: 0,
                reason: "Both ends of the helper loop meet the pan's wall.",
              },
            ]
          : []),
      ],
    },
    parts,
    connections,
    sites,
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "aluminium",
      rests: "aluminium",
    },
  };
}
