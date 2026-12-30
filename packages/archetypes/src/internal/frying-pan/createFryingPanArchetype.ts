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
import { touching } from "../contact-surfaces/touching";
import { FRYING_PAN_BUILD } from "./FRYING_PAN_BUILD";
import { FRYING_PAN_COLORS } from "./FRYING_PAN_COLORS";
import { FRYING_PAN_UNITS } from "./FRYING_PAN_UNITS";

/**
 * A sloped skillet. Its long handle stands on a tang behind a bracket on the
 * wall; both ends of the optional helper loop run into the wall opposite.
 */
export function createFryingPanArchetype(
  params: AutoMovieArchetypeFryingPan.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { location, id, helperHandle, build, colors: chosen, ...dimensions } = params;
  const { tang, tangWidth, tangThickness, ends, root, bracket, bracketDepth, helper, hold } = {
    ...FRYING_PAN_BUILD,
    ...build,
  };
  const colors = { ...FRYING_PAN_COLORS, ...chosen };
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
  const rootHeight = scaled(root, depth);
  const rootPlace = difference<Dimension>(rimRadius, wall);
  const helperHeight = scaled(helper, depth);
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
    offset: { z: scaled(scaled<never>(scaled<never>(-1, inside), toward), wall) },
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
      color: colors.pan,
      surface: "aluminium",
    },
    {
      id: "wall",
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: floorOuter, inner: floorRadius },
          { y: difference(depth, wall), outer: rimRadius, inner: rootPlace },
        ],
      },
      color: colors.pan,
      surface: "aluminium",
    },
    {
      id: "handleBracket",
      shape: {
        type: "oval",
        across: scaled(0.5, handleWidth),
        along: scaled(scaled<never>(0.5, bracketDepth), wall),
        from: onWall(0, scaled(bracket.from, depth), 1, 0),
        to: onWall(0, scaled(bracket.to, depth), 1, 0),
      },
      color: colors.fitting,
      surface: "steel",
    },
    {
      id: "handleTang",
      shape: {
        type: "oval",
        across: scaled(scaled<never>(0.5, tangWidth), handleWidth),
        along: scaled(scaled<never>(0.5, tangThickness), handleThickness),
        from: onWall(0, rootHeight, 1, 0.5),
        to: alongHandle(tang),
      },
      color: colors.fitting,
      surface: "steel",
    },
    {
      id: "handle",
      shape: {
        type: "oval",
        across: scaled(0.5, handleWidth),
        along: scaled(0.5, handleThickness),
        start: scaled(ends.tang, handleThickness),
        end: scaled(ends.tip, handleThickness),
        from: alongHandle(tang),
        to: alongHandle(1),
      },
      color: colors.handle,
      surface: "wood",
    },
    ...(helperHandle !== undefined
      ? [
          {
            id: "helperGrip",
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
                },
                { x: helperHalf, y: scaled(-1, helperLength), z: 0 },
              ],
            },
            color: colors.fitting,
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
              color: colors.fitting,
              surface: "steel",
            }),
          ),
        ]
      : []),
  ];
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "grip",
      symmetry: "half",
      at: {
        part: "handle",
        align: { y: "center" },
        axes: "model",
        facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
      },
      aperture: handleThickness,
      length: scaled(difference<never>(1, tang), handleLength),
    },
    ...(helperHandle !== undefined
      ? [
          {
            id: "helperGrip",
            symmetry: "none",
            at: {
              part: "helperGrip",
              axes: "model",
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: 1, y: 0, z: 0 },
              },
            },
            aperture: helperThickness,
            length: helperWidth,
          } satisfies Node<IAutoMovieModelSite<Affordance>>,
        ]
      : []),
    {
      id: "inside",
      at: { part: "floor", align: { y: "max" } },
      width: floorDiameter,
      depth: floorDiameter,
    },
    {
      id: "edge",
      at: { part: "wall", align: { y: "max" } },
      width: diameter,
      depth: diameter,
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
            child: { part: "helperGrip", turn: { x: 90 } },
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
        ...(hold === undefined
          ? []
          : [
              {
                terms: { handleLength: difference<never>(1, tang) },
                minimum: hold,
                reason: "A whole hand fits on the handle beyond its tang.",
              },
            ]),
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
            ]
          : []),
      ],
    },
    parts,
    connections,
    sites: touching(sites),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "aluminium",
      rests: "aluminium",
    },
  };
}
type Dimension = AutoMovieArchetypeFryingPan.Dimension;
type Affordance = AutoMovieArchetypeFryingPan.Affordance;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Anchor = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelAnchor,
  Dimension
>;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
