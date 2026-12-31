/** Signed coordinate of a named joint centre in the wearer's surface frame, in metres. */
export interface IAutoMovieGarmentWearerJoint {
  readonly type: "wearerJoint";
  readonly joint: string;
  readonly axis: "x" | "y" | "z";
}
