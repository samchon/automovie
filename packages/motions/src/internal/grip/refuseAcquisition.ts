import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** A reached hand still needs a material grasp before it can take custody. */
export function refuseAcquisition(site: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "affordance",
    value: site,
    feasible: null,
    reason: "the displayed fingers cannot take the selected grip",
    fix: "bring the body within reach or choose another grasp",
  });
}
