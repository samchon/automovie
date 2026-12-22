import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelLimit,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeFryingPan } from "../../models/props/household/AutoMovieArchetypeFryingPan";
import { FRYING_PAN_BANDS } from "./FRYING_PAN_BANDS";
import { FRYING_PAN_UNITS } from "./FRYING_PAN_UNITS";

type Dimension = AutoMovieArchetypeFryingPan.Dimension;
type Affordance = AutoMovieArchetypeFryingPan.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const ALUMINIUM: string = "#8a9096";
const HANDLE: string = "#3a2a1e";
const HELPER: string = "#5b5f63";

/** A sloped skillet with a long handle and an optional short helper loop. */
export function createFryingPanArchetype(
  params: AutoMovieArchetypeFryingPan.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { location, id, helperHandle, ...dimensions } = params;
  const diameter = { dimension: "diameter" } as const;
  const depth = { dimension: "depth" } as const;
  const floorDiameter = { dimension: "floorDiameter" } as const;
  const wallThickness = { dimension: "wallThickness" } as const;
  const handleLength = { dimension: "handleLength" } as const;
  const handleRise = { dimension: "handleRise" } as const;
  const handleWidth = { dimension: "handleWidth" } as const;
  const handleThickness = { dimension: "handleThickness" } as const;
  const helperLength = { dimension: "helperHandleLength" } as const;
  const helperWidth = { dimension: "helperHandleWidth" } as const;
  const helperThickness = { dimension: "helperHandleThickness" } as const;
  const rimRadius = { operator: "*", left: 0.5, right: diameter } as const;
  const floorRadius = {
    operator: "*",
    left: 0.5,
    right: floorDiameter,
  } as const;
  const floorOuter = {
    operator: "+",
    left: floorRadius,
    right: wallThickness,
  } as const;
  const rimInner = {
    operator: "-",
    left: rimRadius,
    right: wallThickness,
  } as const;
  const wallHeight = {
    operator: "-",
    left: depth,
    right: wallThickness,
  } as const;
  const negativeWall = {
    operator: "*",
    left: -1,
    right: wallThickness,
  } as const;
  const handleHalfWidth = {
    operator: "*",
    left: 0.5,
    right: handleWidth,
  } as const;
  const handleHalfThickness = {
    operator: "*",
    left: 0.5,
    right: handleThickness,
  } as const;
  const negativeHelperLength = {
    operator: "*",
    left: -1,
    right: helperLength,
  } as const;
  const helperHalfThickness = {
    operator: "*",
    left: 0.5,
    right: helperThickness,
  } as const;
  const helperOutlineHalf = {
    operator: "*",
    left: 0.5,
    right: {
      operator: "+",
      left: helperWidth,
      right: helperThickness,
    },
  } as const;
  const negativeHelperOutlineHalf = {
    operator: "*",
    left: -1,
    right: helperOutlineHalf,
  } as const;
  const gripLength = {
    operator: "-",
    left: handleLength,
    right: wallThickness,
  } as const;
  const helperOffset = {
    operator: "-",
    left: wallThickness,
    right: helperLength,
  } as const;
  const tipY = {
    operator: "+",
    left: negativeWall,
    right: handleRise,
  } as const;
  const tipZ = {
    operator: "+",
    left: negativeWall,
    right: handleLength,
  } as const;
  const root = {
    part: "wall",
    align: { y: "max", z: "max" },
    offset: { y: negativeWall, z: negativeWall },
  } as const;
  const tip = {
    part: "wall",
    align: { y: "max", z: "max" },
    offset: { y: tipY, z: tipZ },
  } as const;
  const fixed: Partial<Record<Dimension, number>> = { ...dimensions };
  if (helperHandle !== undefined) {
    fixed.helperHandleLength = helperHandle.length;
    fixed.helperHandleWidth = helperHandle.width;
    fixed.helperHandleThickness = helperHandle.thickness;
  }
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    diameter: authored("m", "The round rim is the widest part of the bowl."),
    depth: authored("m", "The wall rises from the floor to the rim."),
    floorDiameter: authored(
      "m",
      "The flat cooking floor is narrower than the rim.",
    ),
    wallThickness: authored(
      "m",
      "The pan wall and floor have one positive thickness.",
    ),
    handleLength: authored("m", "The long handle reaches beyond the pan wall."),
    handleRise: authored(
      "m",
      "The long handle rises from its root on the wall.",
    ),
    handleWidth: authored("m", "The handle bar has a positive width."),
    handleThickness: authored("m", "The handle bar has a positive thickness."),
    mass: authored("kg", "The whole pan has a positive mass."),
  };
  if (helperHandle !== undefined) {
    limits.helperHandleLength = authored(
      "m",
      "The helper loop reaches beyond the pan wall.",
    );
    limits.helperHandleWidth = authored(
      "m",
      "The helper loop has a positive clear width.",
    );
    limits.helperHandleThickness = authored(
      "m",
      "The helper loop wire has a positive diameter.",
    );
  }
  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "floor",
      shape: {
        type: "cylinder",
        radius: floorOuter,
        height: wallThickness,
      },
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
          { y: wallHeight, outer: rimRadius, inner: rimInner },
        ],
      },
      color: ALUMINIUM,
      surface: "aluminium",
    },
    {
      id: "handle",
      shape: {
        type: "oval",
        across: handleHalfWidth,
        along: handleHalfThickness,
        sides: 12,
        latitudes: 3,
        from: root,
        to: tip,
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
              radius: helperHalfThickness,
              points: [
                { x: negativeHelperOutlineHalf, y: negativeHelperLength, z: 0 },
                {
                  center: { x: 0, y: negativeHelperOutlineHalf },
                  radii: {
                    x: helperOutlineHalf,
                    y: helperOutlineHalf,
                  },
                  from: 180,
                  to: 0,
                  segments: 12,
                },
                { x: helperOutlineHalf, y: negativeHelperLength, z: 0 },
              ],
            },
            color: HELPER,
            surface: "steel",
          } satisfies Node<IAutoMovieModelElement>,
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
        facing: {
          out: { x: 0, y: 1, z: 0 },
          along: "y",
        },
      },
      grip: "power",
      aperture: handleThickness,
      length: gripLength,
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
  const helperRoot = {
    part: "wall",
    align: { y: "max", z: "min" },
    offset: { y: negativeWall, z: helperOffset },
  } as const;
  const connections: Node<IAutoMovieModelConnection>[] = [
    { parent: { part: null }, child: { part: "floor", align: { y: "min" } } },
    {
      parent: { part: "floor", align: { y: "max" } },
      child: { part: "wall", align: { y: "min" } },
    },
    ...(helperHandle !== undefined
      ? [
          {
            parent: helperRoot,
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
      limits,
      constraints: [
        {
          terms: { diameter: 1, floorDiameter: -1, wallThickness: -2 },
          minimum: 0,
          reason:
            "The sloped wall widens from the floor's outer edge to the rim.",
        },
        {
          terms: { helperHandleLength: 1, helperHandleWidth: -0.5 },
          minimum: 0,
          reason:
            "The helper loop reaches at least the radius of its rounded end.",
        },
      ],
    },
    parts,
    connections,
    sites,
    physics: {
      mass: { dimension: "mass" },
      material: "aluminium",
    },
  };
}

/** Limits of one authored measurement, positive and required. */
function authored(
  unit: "m" | "kg",
  reason: string,
): IAutoMovieModelLimit<Dimension> {
  return {
    required: true,
    minimum: 0,
    maximum: null,
    open: "minimum",
    unit,
    source: reason,
  };
}
