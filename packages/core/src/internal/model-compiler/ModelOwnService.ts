import type { IModelForm } from "./IModelForm";

/**
 * Builds a part from its shape alone, in the part's own frame. Parts of equal
 * shape share one result.
 *
 * It throws an `Error` for an invalid shape. The message completes a sentence
 * about the part, such as `its radius of 0 is no length`; the compiler names the
 * part and returns the finding beside the others.
 *
 * @template Shape The declaration it serves.
 */
export type ModelOwnService<Shape> = (shape: Shape) => IModelForm;
