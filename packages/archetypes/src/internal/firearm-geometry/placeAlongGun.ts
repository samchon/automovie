import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

/**
 * Lays a tube, which starts at its own origin and rises along `+Y`, along a gun:
 * from a height and a distance ahead of the origin toward `+Z`.
 */
export function placeAlongGun<D extends string>(
  part: string,
  y: Bind<D>,
  z: Bind<D>,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, D> {
  return {
    parent: {
      part: null,
      offset: { y, z },
      facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
    },
    child: { part },
  };
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
