import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

/**
 * An upright case of five panels, open toward `+Z`: the parts `side-left` on
 * `+X`, `side-right`, `back`, `bottom` and `roof`. The bottom and the roof lie
 * between the sides, before the back.
 *
 * @param size Outer width, height and depth, the panels' thickness, and the name
 *   and height of a lowest board other than the panel `bottom`.
 * @param at Height of its underside and the place of its rear face.
 * @param look The panels' colour, surface and finish.
 * @returns Its parts and their places.
 */
export function declareHollowCase<D extends string>(
  size: Readonly<{
    width: Value<D>;
    height: Value<D>;
    depth: Value<D>;
    panel: Value<D>;
    floor?: Readonly<{ part: string; height: Value<D> }>;
  }>,
  at: Readonly<{ y: Value<D>; z: Value<D> }>,
  look: Readonly<Pick<IAutoMovieModelElement, "color" | "surface" | "roughness">>,
): {
  parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[];
  connections: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, D>[];
} {
  const { height, depth, panel, floor = {
    part: "bottom",
    height: panel,
  } } = size;
  const inner = {
    operator: "-",
    left: size.width,
    right: { operator: "*", left: 2, right: panel },
  } as const;
  const inside = { operator: "-", left: depth, right: panel } as const;
  const board = (
    id: string,
    width: Value<D>,
    tall: Value<D>,
    deep: Value<D>,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D> => ({
    id,
    shape: { type: "box", width, height: tall, depth: deep },
    ...look,
  });
  return {
    parts: [
      board("side-left", panel, height, depth),
      board("side-right", panel, height, depth),
      board("back", inner, height, panel),
      board(floor.part, inner, floor.height, inside),
      board("roof", inner, panel, inside),
    ],
    connections: [
      {
        parent: { part: null, offset: at },
        child: { part: "back", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "back", align: { x: "max", z: "min" } },
        child: { part: "side-left", align: { x: "min", z: "min" } },
      },
      {
        parent: { part: "back", align: { x: "min", z: "min" } },
        child: { part: "side-right", align: { x: "max", z: "min" } },
      },
      {
        parent: { part: "back", align: { y: "min", z: "max" } },
        child: { part: floor.part, align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "back", align: { y: "max", z: "max" } },
        child: { part: "roof", align: { y: "max", z: "min" } },
      },
    ],
  };
}

type Value<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
