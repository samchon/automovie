import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";

/**
 * A hollow tube along an arc and the connection that places it.
 *
 * @param bend Its first end in the model's frame, the direction to the arc's middle
 *   from there and `side`, the direction about which it turns right-handed.
 * @returns The part and its connection.
 */
export function bentTube<D extends string>(bend: {
  id: string;
  from: Readonly<Partial<Record<"x" | "y" | "z", Bind<D>>>>;
  middle: IAutoMovieVector3;
  side: IAutoMovieVector3;

  /** The arc's radius at the tube's axis, and degrees round it. */
  radius: Bind<D>;
  turn: number;

  /** The tube's outer radius, and its bore as a share of it. */
  tube: Bind<D>;
  bore: number;

  /** Straight lengths of the arc; as many as it needs when absent. */
  segments?: number;
  color: string;
}): {
  part: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>;
  connection: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, D>;
} {
  const circle = (share: number) => [
    {
      center: { x: 0, y: 0 },
      radii: { x: scaled(share, bend.tube), y: scaled(share, bend.tube) },
      from: 0,
      to: 360,
      // An even count has a corner farthest from the arc's middle.
      segments: 24,
    },
  ];
  return {
    part: {
      id: bend.id,
      shape: {
        type: "extrusion",
        outer: circle(1),
        holes: [circle(bend.bore)],
        course: {
          along: { pieces: [{ radius: bend.radius, turn: bend.turn }] },
          ...(bend.segments === undefined ? {} : { segments: bend.segments }),
        },
      },
      color: bend.color,
    },
    // A course starts at its part's origin toward `+Z` and turns toward `+X`.
    connection: {
      parent: {
        part: null,
        offset: bend.from,
        facing: { out: bend.side, along: bend.middle },
      },
      child: { part: bend.id },
    },
  };
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
