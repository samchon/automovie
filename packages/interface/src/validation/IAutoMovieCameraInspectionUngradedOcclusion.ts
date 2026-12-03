/** Occlusion that was not graded, with the reason. */
export interface IAutoMovieCameraInspectionUngradedOcclusion {
  /** Why no grade applies. */
  status: "not-applicable" | "unmeasured" | "no-target-pixels";
}
