import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { roundFace } from "../contact-surfaces/roundFace";
import type { IVesselInputs } from "./IVesselInputs";

/**
 * The floor, wall, rim and inside every vessel shares. The wall flares straight
 * from the floor to the rim, and notches cut its rim into arcs.
 */
export function declareVesselWell(
  build: IVesselInputs.IWellBuild & {
    notches?: IVesselInputs.INotches;
  },
  color: string,
): IVesselWell {
  const { wall, floor, foot, roughness } = build;
  const radius = scaled<Dimension>(0.5, quantity<Dimension>("diameter"));
  const height = quantity<Dimension>("height");
  const tall = difference<Dimension>(height, floor);
  const cut = build.notches?.depth ?? 0;
  const count = build.notches?.count ?? 0;
  const turn = build.notches?.turn ?? 0;
  /** The wall's section a share of the way up from the floor to the rim. */
  const station = (at: number, y: Value) => {
    const outer = scaled(foot + (1 - foot) * at, radius);
    return { y, outer, inner: difference<Dimension>(outer, wall) };
  };
  const pitch = 360 / Math.max(count, 1);
  // The arcs lie about the axes, so that a cut rim keeps its full diameter.
  const rims = Array.from({ length: count }, (_, index) => ({
    id: `rim-${index}`,
    from: index * pitch - (pitch - turn) / 2,
    to: index * pitch + (pitch - turn) / 2,
  }));
  return {
    parts: [
      {
        id: "floor",
        shape: { type: "cylinder", radius: scaled(foot, radius), height: floor },
        color,
        roughness,
      },
      {
        id: "wall",
        shape: {
          type: "tube",
          segments: SIDES,
          stations: [station(0, 0), station(1 - cut, scaled(1 - cut, tall))],
        },
        color,
        roughness,
      },
      ...rims.map(
        ({
          id,
          from,
          to,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id,
          shape: {
            type: "tube",
            // An even number of sides puts a corner on the arc's middle.
            segments: 2 * Math.ceil((SIDES * (to - from)) / 720),
            stations: [station(1 - cut, 0), station(1, scaled(cut, tall))],
            arc: { from, to },
          },
          color,
          roughness,
        }),
      ),
    ],
    connections: [
      { parent: { part: null }, child: { part: "floor", align: { y: "min" } } },
      {
        parent: { part: "floor", align: { y: "max" } },
        child: { part: "wall", align: { y: "min" } },
      },
      ...rims.map(({ id }) => ({
        parent: { part: "wall", align: { y: "max" } } as const,
        child: { part: id, align: { y: "min" } } as const,
      })),
    ],
    sites: [
      {
        id: "edge",
        at: { part: null, offset: { y: height } },
        width: quantity("diameter"),
        depth: quantity("diameter"),
      },
      {
        id: "inside",
        at: { part: "floor", align: { y: "max" } },
        materialPart: "floor",
        // The rim's arcs stand on the wall, not on the floor.
        cover: { clear: ["wall"] },
        surface: roundFace<Dimension>(
          difference<Dimension>(scaled(foot, radius), wall),
        ),
      },
    ],
    rests: rims.map(
      (
        _,
        index,
      ): IAutoMovieModelDeclaration.INode<
        IAutoMovieModelSite<`rest-${number}`>,
        Dimension
      > => ({
        id: `rest-${index}`,
        at: {
          part: null,
          offset: { y: sum<Dimension>(floor, scaled(1 - cut, tall)) },
          turn: { y: -(index + 0.5) * pitch },
          reach: {
            x: difference<Dimension>(
              scaled(foot + (1 - foot) * (1 - cut), radius),
              wall / 2,
            ),
          },
        },
        materialPart: "wall",
        width: wall,
        // The chord across the notch.
        depth: {
          operator: "*",
          left: { function: "sin", of: turn / 2 },
          right: scaled(2 * (foot + (1 - foot) * (1 - cut)), radius),
        },
      }),
    ),
  };
}
type Dimension = IVesselInputs.Dimension;

type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Flat sides of a whole wall. */
const SIDES: number = 32;

/** An open vessel's round floor and wall, its rim and its supported inside. */
interface IVesselWell {
  parts: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelElement,
    Dimension
  >[];
  connections: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelConnection,
    Dimension
  >[];
  sites: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelSite<"edge" | "inside">,
    Dimension
  >[];

  /** The bottoms of the notches, from `+X` toward `+Z`. */
  rests: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelSite<`rest-${number}`>,
    Dimension
  >[];
}
