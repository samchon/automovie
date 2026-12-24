import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelRelation,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHingedCabinet } from "../../models/furniture/AutoMovieArchetypeHingedCabinet";
import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { scaled } from "../authored-measures/scaled";
import { STORAGE_PULL } from "./STORAGE_PULL";
import { declareBarPull } from "./declareBarPull";

/**
 * A door that hangs before a hollow case on one of its sides and carries an
 * upright pull near its free edge.
 *
 * @param door The door's part and its hinge, the pull's part and its site, the
 *   case's side it hangs on, and `1` where that side is on `+X`.
 * @param size The door's width and height, and how high over its lower edge the
 *   pull stands.
 * @param look The door's colour and surface.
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
  size: Readonly<{ width: Value; height: Value; pullHeight: Value }>,
  look: Readonly<Pick<IAutoMovieModelElement, "color" | "surface">>,
): {
  parts: Node<IAutoMovieModelElement>[];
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
        ...look,
      },
      ...pull.parts,
    ],
    connection: {
      parent: { part: side, align: { x: outer, z: "max" } },
      child: { part, align: { x: outer, z: "min" } },
    },
    joint: {
      id: door.hinge,
      kind: "hinge",
      at: {
        part: side,
        align: { x: outer, y: "min", z: "max" },
        offset: { y: size.pullHeight, z: leaf },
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
type Id = AutoMovieArchetypeHingedCabinet.Affordance;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
