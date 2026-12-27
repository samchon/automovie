import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelJoint,
  IAutoMovieModelRelation,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { STORAGE_PULL } from "./STORAGE_PULL";
import { declareBarPull } from "./declareBarPull";

/**
 * A door that hangs before a hollow case on one of its sides and carries an
 * upright pull near its free edge.
 *
 * @param door The door's part and its hinge, the pull's part and its site, the
 *   case's side it hangs on, and `1` where that side is on `+X`.
 * @param size The door's width and height, how far its lower edge is over the
 *   case's sides, and how high over that edge the pull stands.
 * @param look The door's color, surface and finish, and the pull's color.
 */
export function declareCabinetDoor(
  door: Readonly<{
    part: string;
    hinge: Id;
    pull: string;
    grasp: Id;
    side: "side-left" | "side-right";
    sign: 1 | -1;
  }>,
  size: Readonly<{
    width: Value;
    height: Value;
    below: Value;
    pullHeight: Value;
  }>,
  look: Readonly<{
    door: Readonly<Pick<IAutoMovieModelElement, "color" | "surface" | "roughness">>;
    pull: string;
  }>,
): {
  parts: Node<IAutoMovieModelElement>[];
  fit: Node<IAutoMovieModelFit>;
  connection: Node<IAutoMovieModelConnection>;
  joint: Node<IAutoMovieModelJoint<Id>>;
  site: Node<IAutoMovieModelSite<Id>>;
  relation: IAutoMovieModelRelation<never>;
} {
  const { part, sign, side } = door;
  const outer = sign === 1 ? "max" : "min";
  const leaf = { dimension: "leaf" } as const;
  const pull = declareBarPull<Dimension>(
    door.pull,
    {
      part,
      align: { x: sign === 1 ? "min" : "max", y: "min" },
      x: scaled<Dimension>(sign, { dimension: "pullInset" }),
      y: size.pullHeight,
    },
    "y",
    STORAGE_PULL,
    look.pull,
  );
  return {
    parts: [
      {
        id: part,
        shape: {
          type: "box",
          width: size.width,
          height: size.height,
          depth: leaf,
        },
        ...look.door,
      },
      ...pull.parts,
    ],
    fit: pull.fit,
    connection: {
      parent: {
        part: side,
        align: { x: outer, y: "min", z: "max" },
        offset: { y: size.below },
      },
      child: { part, align: { x: outer, y: "min", z: "min" } },
    },
    joint: {
      id: door.hinge,
      kind: "hinge",
      at: {
        part: side,
        align: { x: outer, y: "min", z: "max" },
        offset: { y: sum<Dimension>(size.below, size.pullHeight), z: leaf },
        facing: {
          out: { x: 0, y: sign, z: 0 },
          along: { x: -sign, y: 0, z: 0 },
        },
      },
      travel: { dimension: "swing" },
      carries: [part, ...pull.parts.map(({ id }) => id)],
    },
    site: { id: door.grasp, ...pull.handle },
    relation: pull.relation,
  };
}
type Dimension = AutoMovieArchetypeStorage.Dimension;
type Id = AutoMovieArchetypeStorage.Affordance;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
