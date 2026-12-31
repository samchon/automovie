import type { AutoMovieArchetypeQuadrupedBody } from "../../../../templates/animals/AutoMovieArchetypeQuadrupedBody";

/**
 * A stock body under the author's proportions. Limbs stated by their lengths and
 * stance take the place of a source rig's chains, and a point of buttock that of
 * the stock croup, which reaches a point of its own.
 */
export function changeQuadrupedBody(
  own: Readonly<AutoMovieArchetypeQuadrupedBody.IBody>,
  stated: AutoMovieArchetypeQuadrupedBody.IBuild["body"],
): AutoMovieArchetypeQuadrupedBody.IBody {
  const body: AutoMovieArchetypeQuadrupedBody.IBody = { ...own, ...stated };
  const { lengths, stance } = body;
  const jointed: boolean = stated?.chains === undefined
    && lengths.fore !== undefined && lengths.hind !== undefined
    && stance.fore !== undefined && stance.hind !== undefined;
  const reaching: boolean = stated?.buttock !== undefined &&
    stated.croup === undefined;
  return {
    ...body,
    ...(jointed ? { chains: undefined } : {}),
    ...(reaching ? { croup: undefined } : {}),
  };
}
