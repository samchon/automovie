export interface ILimbFailure {
  readonly success: false;
  readonly type: "segment" | "hinge" | "range" | "direction" | "pole" | "uncertain" | "ray";
}
