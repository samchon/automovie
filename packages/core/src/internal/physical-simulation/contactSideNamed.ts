import type { IAutoMovieContactReceipt } from "@automovie/interface";

/** Whether a collider side names its body, segment, shape and material. */
export function contactSideNamed(side: IAutoMovieContactReceipt["a"]): boolean {
  return (
    side.body.trim().length > 0 &&
    side.bone.trim().length > 0 &&
    side.shape.trim().length > 0 &&
    side.material.trim().length > 0
  );
}
