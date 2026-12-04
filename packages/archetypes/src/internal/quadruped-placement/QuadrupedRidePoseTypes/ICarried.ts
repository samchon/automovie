import type { IAutoMovieTransform } from "@automovie/interface";
import { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";

/**
 * A contact a body bone carries, with its neutral frame.
 */
export interface ICarried {
  /*
   * The contact's id.
   */
  id: string;

  /*
   * The carrying bone.
   */
  bone: AutoMovieArchetypeQuadrupedBody.Bone;

  /*
   * The contact's frame in the neutral model, metres.
   */
  frame: IAutoMovieTransform;
}
