import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import type { AutoMovieArchetypePlatformBed } from "../../models/furniture/AutoMovieArchetypePlatformBed";
import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";
import { FURNITURE_BOARD } from "../furniture-geometry/FURNITURE_BOARD";
import { FURNITURE_LIP } from "../furniture-geometry/FURNITURE_LIP";
import { declareLiftSites } from "../furniture-geometry/declareLiftSites";
import { declareBedSites } from "./declareBedSites";
import { drawBed } from "./drawBed";

type Dimension = AutoMovieArchetypeBed.Dimension;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const WOOD: string = "#8a6a4a";

/** Radius of a foot and its middle in from the base's faces, metres: authored. */
const FOOT = { radius: 0.03, inset: 0.07 } as const;

/** The middle of a grip in from the head or foot end, metres: authored. */
const GRIP: number = 0.17;

/** Each side board, its face of the base and the way inward. */
const BOARDS = [
  { id: "side-board-left", edge: "max", inward: -1 },
  { id: "side-board-right", edge: "min", inward: 1 },
] as const;

/** A platform bed with a mattress, base and headboard at `-Z`. */
export function createPlatformBedArchetype(
  params: AutoMovieArchetypePlatformBed.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePlatformBed.Affordance,
  Dimension
> {
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const height = { dimension: "height" } as const;
  const thickness = { dimension: "thickness" } as const;
  const mass = { dimension: "mass" } as const;
  const raised = params.footHeight !== undefined;
  // On feet, the base's underside clears the side boards that hang below it.
  const underside: Value = raised
    ? sum({ dimension: "footHeight" }, FURNITURE_LIP)
    : 0;
  const base = difference<Dimension>(difference(height, thickness), underside);
  const headboard = { operator: "+", left: height, right: 0.4 } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "bed",
    name: `${params.kind} bed`,
    draw: drawBed(params.kind, params, seed),
    parts: [
      {
        id: "mattress",
        shape: { type: "box", width, height: thickness, depth: length },
        color: "#e7e3da",
        // Authored, equal to the base: foam on a hollow box.
        density: 0.3,
      },
      {
        id: "base",
        shape: { type: "box", width, height: base, depth: length },
        color: WOOD,
        density: 0.3,
      },
      {
        id: "headboard",
        shape: { type: "box", width, height: headboard, depth: 0.04 },
        color: WOOD,
      },
      ...(raised ? declareUnderframe(length) : []),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: underside } },
        child: { part: "base", align: { y: "min" } },
      },
      {
        parent: { part: "base", align: { y: "max" } },
        child: { part: "mattress", align: { y: "min" } },
      },
      {
        parent: {
          part: "base",
          align: { y: "min", z: "min" },
          offset: { y: { operator: "*", left: -1, right: underside } },
        },
        child: { part: "headboard", align: { y: "min", z: "max" } },
      },
      ...(raised ? BOARDS : []).map(
        ({ id, edge }): Node<IAutoMovieModelConnection> => ({
          parent: { part: "base", align: { x: edge, y: "min" } },
          child: { part: id, align: { x: edge, y: "max" } },
        }),
      ),
    ],
    sites: [
      ...declareBedSites("mattress", width, length),
      ...(raised
        ? declareLiftSites<Dimension>({
            parts: {
              frontLeftLift: "side-board-left",
              frontRightLift: "side-board-right",
              rearLeftLift: "side-board-left",
              rearRightLift: "side-board-right",
            },
            along: "z",
            x: FURNITURE_BOARD / 2,
            z: GRIP,
            aperture: FURNITURE_BOARD,
          })
        : []),
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}

/** Four feet under the base and the two boards that hang along its sides. */
function declareUnderframe(length: Value): Node<IAutoMovieModelElement>[] {
  return [
    ...BOARDS.map(
      ({ id }): Node<IAutoMovieModelElement> => ({
        id,
        shape: {
          type: "box",
          width: FURNITURE_BOARD,
          height: FURNITURE_LIP,
          depth: length,
        },
        color: WOOD,
      }),
    ),
    ...BOARDS.flatMap(({ edge, inward }) =>
      (
        [
          { end: "max", back: -1 },
          { end: "min", back: 1 },
        ] as const
      ).map(({ end, back }): Node<IAutoMovieModelElement> => {
        const top = {
          part: "base",
          align: { x: edge, y: "min", z: end },
          offset: { x: inward * FOOT.inset, z: back * FOOT.inset },
        } as const;
        return {
          id: `foot-${edge}-${end}`,
          shape: {
            type: "strut",
            radius: FOOT.radius,
            from: {
              part: null,
              cast: {
                from: top,
                toward: { x: 0, y: -1, z: 0 },
                stop: { plane: { part: null } },
              },
            },
            to: top,
          },
          color: WOOD,
        };
      }),
    ),
  ];
}
