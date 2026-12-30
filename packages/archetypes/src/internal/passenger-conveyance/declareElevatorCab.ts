import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { ELEVATOR_ROUGHNESS } from "./ELEVATOR_ROUGHNESS";
import { declareElevatorLeaves } from "./declareElevatorLeaves";

/** A lift car with its doors, and the places its riders use. */
export function declareElevatorCab(
  params: Pick<AutoMovieArchetypeElevator.IParams, "wall" | "leaf" | "leaves" | "aside" | "rear">,
  colors: Readonly<Record<AutoMovieArchetypeElevator.Colored, string>>,
): {
  rows: Row[];
  joints: IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<Door>, Dimension>[];
  sites: IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<"entrance" | "rearEntrance" | "inside">, Dimension>[];
} {
  const { wall, aside = 0, rear = false } = params;
  const [width, depth, height] = [
    quantity<Dimension>("width"),
    quantity<Dimension>("depth"),
    quantity<Dimension>("height"),
  ];
  const [door, doorHeight] = [
    quantity<Dimension>("door"),
    quantity<Dimension>("doorHeight"),
  ];
  const outer = sum(width, scaled<Dimension>(2, wall));
  const behind = scaled(-1, depth);
  /** The wall on both sides of a door and over it, whose inner face stands at a place along `Z`. */
  const front = (
    names: readonly [header: string, returns: string],
    z: Length,
    by: "min" | "max",
  ): readonly Row[] => [
    {
      id: names[0],
      size: [door, difference(height, doorHeight), wall],
      on: { part: null, offset: { x: aside, y: doorHeight, z } },
      by: { y: "min", z: by },
      color: colors.walls,
      roughness: ELEVATOR_ROUGHNESS.walls,
    },
    ...SIDES.map(([side, sign, inner]): Row => ({
      id: `${names[1]}-${side}`,
      size: [difference(scaled(0.5, difference(width, door)), scaled<Dimension>(sign, aside)), height, wall],
      on: { part: null, offset: { x: sum(scaled(scaled<never>(sign, 0.5), door), aside), z } },
      by: { x: inner, y: "min", z: by },
      color: colors.walls,
      roughness: ELEVATOR_ROUGHNESS.walls,
    })),
  ];
  const doors = [
    declareElevatorLeaves(params, { z: 0, into: 1 }, 1, colors.doors),
    ...(rear ? [declareElevatorLeaves(params, { z: behind, into: -1 }, -1, colors.doors)] : []),
  ];
  return {
    rows: [
      {
        id: "floor",
        size: [outer, wall, depth],
        on: { part: null },
        by: { y: "max", z: "max" },
        color: colors.floor,
        roughness: ELEVATOR_ROUGHNESS.floor,
      },
      {
        id: "roof",
        size: [outer, wall, depth],
        on: { part: null, offset: { y: height } },
        by: { y: "min", z: "max" },
        color: colors.walls,
        roughness: ELEVATOR_ROUGHNESS.walls,
      },
      ...SIDES.map(([side, sign, inner]): Row => ({
        id: `side-${side}`,
        size: [wall, height, depth],
        on: { part: null, offset: { x: scaled(scaled<never>(sign, 0.5), width) } },
        by: { x: inner, y: "min", z: "max" },
        color: colors.walls,
        roughness: ELEVATOR_ROUGHNESS.walls,
      })),
      ...front(["header", "return"], difference(quantity<Dimension>("returnDepth"), depth), "min"),
      ...(rear
        // As far behind the rear door as the front one is behind its own.
        ? front(["rear-header", "rear-return"], scaled(-1, quantity<Dimension>("returnDepth")), "max")
        : [{
            id: "back",
            size: [outer, height, wall],
            on: { part: null, offset: { z: behind } },
            by: { y: "min", z: "max" },
            color: colors.walls,
            roughness: ELEVATOR_ROUGHNESS.walls,
          } satisfies Row]),
      ...doors.flatMap(({ rows }) => rows),
    ],
    joints: doors.flatMap(({ joints }) => joints),
    sites: [
      {
        id: "entrance",
        at: { part: null, offset: { x: aside } },
        width: door,
        height: doorHeight,
      },
      ...(rear
        ? [{
            id: "rearEntrance" as const,
            at: { part: null, offset: { x: aside, z: behind }, facing: { out: { x: 0, y: 0, z: -1 } } },
            width: door,
            height: doorHeight,
          }]
        : []),
      {
        id: "inside",
        at: { part: "floor", align: { y: "max" } },
        width,
        depth,
      },
    ],
  };
}
type Dimension = AutoMovieArchetypeElevator.Dimension;
type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Row = IAutoMovieModelDeclaration.IBind<IBoxRow, Dimension>;

type Door = AutoMovieArchetypeElevator.Leaf | AutoMovieArchetypeElevator.RearLeaf;

/** Each side with its way along `X` and the edge of a part there that looks inward. */
const SIDES = [
  ["left", 1, "min"],
  ["right", -1, "max"],
] as const;
