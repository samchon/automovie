import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IGoalContext } from "../human-goals/IGoalContext";
import { motionFailure } from "../motion/motionFailure";

/** The frame of a prop in the wrist of a hand that helps to hold it, from the site that the hand grips. */
export function secondMaterial(
  context: IGoalContext,
  { contacts }: Pick<Reader, "contacts">,
  { performer }: Pick<Reader.IAction, "performer">,
  side: AutoMovieHumanSide,
  prop: string,
  time: number,
): IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null> {
  let site: string | undefined;
  for (const { performer: owner, part, kind, support, start, end } of contacts)
    if (owner === performer && part === `${side}Hand` && kind === "grip" && support.kind === "prop" &&
        support.subject === prop && start < time && time <= end) site = support.point;
  const grip = context.rigs.get(performer)?.sites.get(side === "left" ? "gripLeft" : "gripRight");
  const handle: Frame | undefined = site === undefined ? undefined : context.props.sites.get(prop)?.get(site);
  if (!grip || grip.bone !== `${side}Hand` || !handle)
    return motionFailure("motion.release", "reference", prop, "a measured handle under each releasing hand",
      "The second hand has no registered place on the prop.", ["sides"]);
  // The grip frame of the hand lies on the handle, so the prop stands at its inverse.
  return { success: true, value: Rigid.prepareCompose(grip.frame)(Rigid.inverse(handle)) };
}
