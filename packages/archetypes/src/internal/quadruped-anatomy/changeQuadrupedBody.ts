import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";

/**
 * A stock body under the author's proportions. Limbs stated by their lengths and
 * stance take the place of a source rig's chains.
 */
export function changeQuadrupedBody(
  own: Readonly<AutoMovieArchetypeQuadrupedBody.IBody>,
  stated: AutoMovieArchetypeQuadrupedBody.IBuild["body"],
): AutoMovieArchetypeQuadrupedBody.IBody {
  const body: AutoMovieArchetypeQuadrupedBody.IBody = { ...own, ...stated };
  const { lengths, stance } = body;
  return stated?.chains === undefined
    && lengths.fore !== undefined && lengths.hind !== undefined
    && stance.fore !== undefined && stance.hind !== undefined
    ? { ...body, chains: undefined }
    : body;
}
