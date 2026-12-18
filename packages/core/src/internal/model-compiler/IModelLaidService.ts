import type {
  IAutoMovieModelAnchor,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IModelContext } from "./IModelContext";
import type { IModelForm } from "./IModelForm";
import type { IModelMember } from "./IModelMember";

/**
 * Builds a part that other parts of the model place and shape, such as a bar
 * between two anchors or a skin over a limb.
 *
 * The compiler runs it once every part it reads is placed. No connection places
 * such a part.
 *
 * @template Shape The declaration it serves.
 */
export interface IModelLaidService<Shape> {
  /** The parts and anchors the shape names. */
  reads(shape: Shape): IModelLaidService.IReads;

  /**
   * Whether the part is left out of the model, once the parts it reads are
   * placed; it is laid when absent.
   *
   * @throws {Error} As `lay` does.
   */
  leaves?(context: IModelContext, member: IModelMember, shape: Shape): boolean;

  /**
   * Compute the form and the frame.
   *
   * Read another part by `readModelPart` and an anchor by `placeModelAnchor`.
   *
   * @throws {Error} If the shape is invalid. The message completes a sentence
   *   about the part, such as `its ends lie 0 m apart`; the compiler names the
   *   part and returns the finding beside the others.
   */
  lay(
    context: IModelContext,
    member: IModelMember,
    shape: Shape,
  ): IModelLaidService.ILaid;
}
export namespace IModelLaidService {
  /** What a shape reads of its model. */
  export interface IReads {
    /** Parts read by name. */
    readonly parts?: readonly string[];

    /**
     * Parts whose form alone it reads by name, never their frame: one formed
     * apart from any anchor need not be placed first.
     */
    readonly forms?: readonly string[];

    /** Anchors. */
    readonly anchors?: readonly IAutoMovieModelAnchor[];
  }

  /** A computed part. */
  export interface ILaid {
    /** Its shape in its own frame. */
    readonly form: IModelForm;

    /** Its frame in the model. */
    readonly frame: IAutoMovieRigidTransform;
  }
}
