import type {
  IAutoMovieMeasurePhysicalMotionConstraint,
  IAutoMovieMeasurePhysicalMotionConstraintBlendAnchor,
  IAutoMovieMeasurePhysicalMotionConstraintLocalAnchor,
  IAutoMovieMeasurePhysicalMotionConstraintRayAnchor,
} from "@automovie/interface";

export namespace measurePhysicalMotionConstraint {
  /*
   * An admitted anchor whose mode is always tagged, so measurement dispatches on
   * `type` and never re-reads member presence.
   */
  export type IAnchor = ILocalAnchor | IRayAnchor | IBlendAnchor;

  export interface ILocalAnchor extends IAutoMovieMeasurePhysicalMotionConstraintLocalAnchor {
    type: "local";
  }

  export interface IRayAnchor extends IAutoMovieMeasurePhysicalMotionConstraintRayAnchor {
    type: "ray";
  }

  export interface IBlendAnchor extends IAutoMovieMeasurePhysicalMotionConstraintBlendAnchor {
    type: "blend";
  }

  /*
   * Read an authored anchor once. A present `type` selects the mode; an
   * earlier untagged anchor follows its one supplied mode member, which the
   * anchor types keep exclusive.
   */
  export function anchor(
    input: IAutoMovieMeasurePhysicalMotionConstraint.IAnchor,
  ): IAnchor {
    if (
      input.type === "ray" ||
      (input.type === undefined && input.ray !== undefined)
    )
      return { type: "ray", bone: input.bone, ray: input.ray! };
    if (
      input.type === "blend" ||
      (input.type === undefined && input.blend !== undefined)
    )
      return { type: "blend", bone: input.bone, blend: input.blend! };
    return {
      type: "local",
      bone: input.bone,
      ...(input.localPoint === undefined
        ? {}
        : { localPoint: input.localPoint }),
    };
  }
}
