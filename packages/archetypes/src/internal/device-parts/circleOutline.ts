import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

/** Straight edges round the whole circle. */
const EDGES = 16;

/**
 * A whole circle as one ring of an extrusion.
 *
 * @param radius Its radius to its corners.
 * @param centre Its middle; the origin when absent.
 * @returns The ring's one arc entry.
 */
export function circleOutline<D extends string>(
  radius: Bind<D>,
  centre?: Readonly<{ x: Bind<D>; y: Bind<D> }>,
): readonly IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelOutlinePoint,
  D
>[] {
  return [
    {
      center: centre ?? { x: 0, y: 0 },
      radii: { x: radius, y: radius },
      from: 0,
      to: 360,
      segments: EDGES,
    },
  ];
}
