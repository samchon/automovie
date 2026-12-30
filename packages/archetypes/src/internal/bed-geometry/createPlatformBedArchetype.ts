import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypePlatformBed } from "../../models/furniture/AutoMovieArchetypePlatformBed";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import { declareLiftSites } from "../furniture-geometry/declareLiftSites";
import { BED_BUILD } from "./BED_BUILD";
import { BED_COLORS } from "./BED_COLORS";
import { BED_DRESS } from "./BED_DRESS";
import type { IBedInputs } from "./IBedInputs";
import { declareBedSites } from "./declareBedSites";
import { drawBed } from "./drawBed";

type Dimension = IBedInputs.Dimension;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Each side board, its face of the base and the way inward. */
const BOARDS = [
  { id: "side-board-left", edge: "max", inward: -1 },
  { id: "side-board-right", edge: "min", inward: 1 },
] as const;

/** A platform bed with a mattress, base and headboard at `-Z`. */
export function createPlatformBedArchetype(
  { detail, ...params }: AutoMovieArchetypePlatformBed.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePlatformBed.Affordance,
  Dimension
> {
  const build: IBedInputs.IPlatformBuild = {
    ...BED_BUILD[params.kind],
    ...params.build,
  };
  const colors = { ...BED_COLORS[params.kind], ...params.colors };
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const height = { dimension: "height" } as const;
  const thickness = { dimension: "thickness" } as const;
  const mass = { dimension: "mass" } as const;
  const raised = params.footHeight !== undefined;
  // On feet, the base's underside clears the side boards that hang below it.
  const underside: Value = raised
    ? sum({ dimension: "footHeight" }, build.sideBoardDrop)
    : 0;
  const base = difference<Dimension>(difference(height, thickness), underside);
  const headboard: Value = sum(height, build.headboardRise);
  return dressModel<AutoMovieArchetypePlatformBed.Affordance, Dimension>({
    type: "model",
    location: params.location,
    id: params.id ?? "bed",
    name: `${params.kind} bed`,
    draw: drawBed(params.kind, params, seed, build),
    parts: [
      {
        id: "mattress",
        shape: { type: "box", width, height: thickness, depth: length },
        color: colors.mattress,
        density: build.mattressDensity,
        ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
      },
      {
        id: "base",
        shape: { type: "box", width, height: base, depth: length },
        color: colors.frame,
        density: build.baseDensity,
      },
      {
        id: "headboard",
        shape: { type: "box", width, height: headboard, depth: build.headboardThickness },
        color: colors.frame,
      },
      ...(raised ? declareUnderframe(build, colors.frame, length) : []),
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
    sites: touching([
      ...declareBedSites("mattress", width, length),
      ...(raised
        ? declareLiftSites<Dimension>({
            parts: {
              frontLeftGrip: "side-board-left",
              frontRightGrip: "side-board-right",
              rearLeftGrip: "side-board-left",
              rearRightGrip: "side-board-right",
            },
            along: "z",
            x: scaled<never>(0.5, build.sideBoard),
            z: build.gripInset,
            aperture: build.sideBoard,
          })
        : []),
    ]),
    rig: {
      symmetries: sidesAlike([
        ["leftSide", "rightSide"],
        ...(raised
          ? ([
              ["frontLeftGrip", "frontRightGrip"],
              ["rearLeftGrip", "rearRightGrip"],
            ] as const)
          : []),
      ]),
    },
    physics: { mass, material: "composite", acoustic: "soft" },
  }, detail, raised ? BED_DRESS.raised : BED_DRESS.platform);
}

/** Four feet under the base and the two boards that hang along its sides. */
function declareUnderframe(
  build: IBedInputs.IPlatformBuild,
  color: string,
  length: Value,
): Node<IAutoMovieModelElement>[] {
  return [
    ...BOARDS.map(
      ({ id }): Node<IAutoMovieModelElement> => ({
        id,
        shape: {
          type: "box",
          width: build.sideBoard,
          height: build.sideBoardDrop,
          depth: length,
        },
        color,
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
          offset: { x: scaled<never>(inward, build.footInset), z: scaled<never>(back, build.footInset) },
        } as const;
        return {
          id: `foot-${edge}-${end}`,
          shape: {
            type: "strut",
            radius: build.footRadius,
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
          color,
        };
      }),
    ),
  ];
}
