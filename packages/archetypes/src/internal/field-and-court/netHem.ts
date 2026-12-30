import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The straight edge along which a net is tied to its frame: a strip about the line
 * from one place to another.
 *
 * @param id The site's id.
 * @param from Where the edge begins, in the model's own frame or that of its copy.
 * @param to Where it ends.
 * @param out The way the strip faces. Between two nets that share the edge it
 *   lies between theirs, so that it reaches into both.
 * @param deep The strip's width across the edge, metres.
 */
export function netHem<Id extends string, Dimension extends string>(
  id: Id,
  from: Place<Dimension>,
  to: Place<Dimension>,
  out: IAutoMovieVector3,
  deep: IAutoMovieModelDeclaration.IBind<number, Dimension>,
): { readonly id: Id } & Omit<
  IAutoMovieModelDeclaration.INode<IAutoMovieModelSite, Dimension>,
  "id" | "rides"
> {
  const end = { part: null, offset: to } as const;
  return {
    id,
    at: { part: null, offset: from, facing: { out, along: { to: end } } },
    to: end,
    width: { between: [{ part: null, offset: from }, end] },
    depth: deep,
  };
}

/** A place in the frame of the net's model, metres. */
type Place<Dimension extends string> = IAutoMovieModelDeclaration.IBind<
  { x: number; y: number; z: number },
  Dimension
>;
