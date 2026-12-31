import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { quotient } from "../authored-measures/quotient";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import type { IVesselInputs } from "./IVesselInputs";
import { rimSector } from "./rimSector";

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
  const count = build.notches?.count ?? 0;
  const cut = build.notches?.depth ?? 0;
  const turn = build.notches?.turn ?? 0;
  const bottom = difference<never>(1, cut);
  const rimBase = scaled(difference<never>(1, scaled<never>(cut, difference<never>(1, foot))), radius);
  const station = (outer: Value, y: Value) => ({
    y, outer, inner: difference<Dimension>(outer, wall),
  });
  const side = (outer: Value, height: Value): IAutoMovieModelDeclaration.INode<
    IAutoMovieModelElement, Dimension
  > => ({
    id: "wall",
    shape: {
      type: "tube",
      segments: SIDES,
      stations: [station(scaled(foot, radius), 0), station(outer, height)],
    },
    color,
    roughness,
  });
  const plain = side(radius, tall);
  const { arc, bearing } = rimSector<IAutoMovieCountedGroup.Index>({ dimension: "{notch}" }, count, turn);
  return {
    parts: [
      {
        id: "floor",
        shape: { type: "cylinder", radius: scaled(foot, radius), height: floor },
        color,
        roughness,
      },
      ...(build.notches ? [] : [plain]),
    ],
    connections: [
      { parent: { part: null }, child: { part: "floor", align: { y: "min" } } },
      {
        parent: { part: "floor", align: { y: "max" } },
        child: { part: "wall", align: { y: "min" } },
      },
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
        surface: {
          type: "round",
          radius: difference<Dimension>(scaled(foot, radius), wall),
        },
      },
    ],
    groups: build.notches ? [{
      index: "notch",
      count: { name: "notches", value: count, least: 0, reason: "The rim can be unbroken." },
      empty: { parts: [plain] },
      atFirst: { parts: [side(rimBase, scaled(bottom, tall))] },
      each: {
        parts: [{
          id: "rim-{notch}",
          shape: {
            type: "tube",
            // An even number of sides puts a corner on the arc's middle.
            segments: scaled<IAutoMovieCountedGroup.Index>(-2, {
              function: "floor",
              of: scaled<IAutoMovieCountedGroup.Index>(
                quotient<never>(scaled<never>(-1, SIDES), 720),
                difference(arc.to, arc.from),
              ),
            }),
            stations: [station(rimBase, 0), station(radius, scaled(cut, tall))],
            arc,
          },
          color,
          roughness,
        }],
        connections: [{
          parent: { part: "wall", align: { y: "max" } },
          child: { part: "rim-{notch}", align: { y: "min" } },
        }],
        sites: touching([{
          id: "rest-{notch}",
          at: {
            part: null,
            offset: { y: sum<Dimension>(floor, scaled(bottom, tall)) },
            turn: { y: bearing },
            reach: { x: difference<Dimension>(rimBase, scaled<never>(0.5, wall)) },
          },
          materialPart: "wall",
          width: wall,
          // The chord across the notch.
          depth: scaled<Dimension>({ function: "sin", of: scaled<never>(0.5, turn) }, scaled(2, rimBase)),
        }]),
      },
    }] : undefined,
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

  /** The cut wall, each arc and its rest, or the unbroken wall of a dish without cuts. */
  groups?: readonly IAutoMovieModelDeclaration.IGroup<Dimension>[];
}
