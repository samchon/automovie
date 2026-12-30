import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { ELEVATOR_ROUGHNESS } from "./ELEVATOR_ROUGHNESS";
import { elevatorLeaves } from "./elevatorLeaves";
import { rearElevatorLeaf } from "./rearElevatorLeaf";

/**
 * The leaves of a lift's door, closed, each sliding to its own side until it clears
 * the door.
 *
 * @param params The leaves, their thickness and how far the door stands aside.
 * @param face The plane of the leaves in the first layer, metres along `Z`, and the
 *   way along `Z` in which they and the layers behind them stand from it.
 * @param out The way out of the car along `Z`; back, the leaves are those of its rear
 *   door.
 * @param color The leaves' colour.
 */
export function declareElevatorLeaves(
  { leaf, leaves, aside = 0 }: Pick<AutoMovieArchetypeElevator.IParams, "leaf" | "leaves" | "aside">,
  face: { readonly z: IAutoMovieModelDeclaration.IBind<number, Dimension>; readonly into: 1 | -1 },
  out: 1 | -1,
  color: string,
): {
  rows: IAutoMovieModelDeclaration.IBind<IBoxRow, Dimension>[];
  joints: IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<Leaf>, Dimension>[];
} {
  const door = quantity<Dimension>("door");
  const rows = elevatorLeaves(leaves).map((each) => ({
    ...each,
    id: out === 1 ? each.id : rearElevatorLeaf(each.id),
  }));
  return {
    rows: rows.map(
      (
        { id, from, width, layer },
      ): IAutoMovieModelDeclaration.IBind<IBoxRow, Dimension> => ({
        id: `${id}-leaf`,
        size: [scaled(width, door), quantity("doorHeight"), leaf],
        on: {
          part: null,
          offset: {
            x: sum<Dimension>({ operator: "*", left: from, right: door }, aside),
            z: layer === 0
              ? face.z
              : sum(
                  face.z,
                  scaled(
                    scaled<Dimension>(layer, face.into),
                    sum(leaf, quantity<Dimension>("leafGap")),
                  ),
                ),
          },
        },
        by: { x: "min", y: "min", z: face.into === 1 ? "min" : "max" },
        color,
        roughness: ELEVATOR_ROUGHNESS.doors,
      }),
    ),
    joints: rows.map(({ id, sign, travel }) => ({
      id,
      kind: "slider",
      at: {
        part: `${id}-leaf`,
        align: { z: out === 1 ? "max" : "min" },
        facing: {
          out: { x: 0, y: 0, z: out },
          along: { x: sign, y: 0, z: 0 },
        },
      },
      carries: [`${id}-leaf`],
      rides: null,
      travel: { operator: "*" as const, left: travel, right: door },
    })),
  };
}
type Dimension = AutoMovieArchetypeElevator.Dimension;

type Leaf = AutoMovieArchetypeElevator.Leaf | AutoMovieArchetypeElevator.RearLeaf;
