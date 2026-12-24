import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IDriveInput } from "../human-drive/IDriveInput";
import type { IDriveModel } from "../human-drive/IDriveModel";
import { motionFailure } from "../motion/motionFailure";
import { hingeArm } from "./hingeArm";
import { swingSeconds } from "./swingSeconds";

export function bindGripMechanism(
  model: Pick<IDriveModel, "affordances" | "joints">,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "gripDrive" }>["props"],
  path: IDriveInput["path"],
): IAutoMovieResult<IMechanism, IAutoMovieCompilerFinding, null> {
  const { target, mechanism, time, driveStart = time, holdEnd = "end", release = holdEnd } = props;
  if (
    target.type !== "site" ||
    target.along ||
    props.profile ||
    props.speed !== undefined
  )
    return motionFailure("motion.drive", "service", row.action, "a native site with a scheduled minimum-jerk move",
      "An offset handle, custom travel profile or pace requires a separate binding.", path);
  const site = model.affordances.find((item) => item.id === target.site);
  if (!site) return motionFailure("motion.drive", "affordance", target.site, "a measured operating site",
    "The prop has no such site.", [...path, "target", "site"]);
  const times = new Map(
    row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const start = times.get(props.start ?? "start");
  const close = times.get(time);
  const from = times.get(driveStart);
  const to = times.get(holdEnd);
  const open = times.get(release);
  const back = times.get(props.end ?? "end");
  if (start !== undefined && close !== undefined && from !== undefined && to !== undefined &&
      open !== undefined && back !== undefined && start <= close && close <= from && from < to &&
      to <= open && open <= back && (props.end === undefined || open < back)) {
    // Ordered grip, drive, release and return instants.
  } else return motionFailure("motion.drive", "timing", row.action, "ordered grip, motion, release and return instants",
    "The mechanism must move within the grip and finish before the hand returns.", path);

  // modelSite publishes the articulation carrying the site's physical part.
  // A handle riding the axle already carries its radial offset.
  let articulation: string = site.id;
  let travel: IDriveInput["keys"][number]["travel"];
  if (mechanism.type === "swing") {
    if (mechanism.hinge)
      return motionFailure("motion.drive", "service", site.id, "a swing about the native axis",
        "This swing needs an independent hinge axis.", [...path, "mechanism"]);
    const arm = hingeArm(model.joints, site);
    if ((site.kind !== "handle" && site.kind !== "bar") || !arm)
      return motionFailure("motion.drive", "affordance", site.id, "a grip carried by a hinge or crank",
        "The operating site does not ride a single angular hinge or crank axis.", [...path, "target", "site"]);
    articulation = arm.articulation;
    if (typeof mechanism.angle === "string") {
      if (mechanism.load) return motionFailure("motion.drive", "service", site.id, "a loaded swing by a stated angle",
        "The force budget of a swing to a stop needs the angle left at entry.", [...path, "mechanism", "load"]);
      travel = mechanism.angle;
    } else if (mechanism.load || mechanism.toward === "normal") {
      if (arm.radius > 0 && (mechanism.toward !== "normal" || arm.pull)) {
        // Valid offset hinge arm.
      } else return motionFailure("motion.drive", "affordance", site.id, "an offset handle with a defined swing",
        "The hinge cannot drive this handle in the requested direction.", [...path, "mechanism"]);
      const minimum = swingSeconds(mechanism.angle, mechanism.load, arm.radius);
      // Detect overflow / infinite duration from insufficient swing torque.
      if (
        minimum < Infinity &&
        to - from + Number.EPSILON * Math.max(1, to, from) >= minimum
      ) {
        // Stroke fits the applied force budget.
      } else return motionFailure("motion.drive", "range", to - from, "enough time and torque for the loaded swing",
        "The stroke exceeds the applied force budget.", [...path, "mechanism", "load"]);
      travel = mechanism.angle * (mechanism.toward === "normal" ? arm.pull : 1);
    } else travel = mechanism.angle;
  } else if (
    mechanism.type === "press" &&
    (site.kind === "button" ||
    site.kind === "pedal")
  ) {
    const distance = mechanism.travel ?? site.travel;
    if (distance !== undefined && distance > 0) {
      // Positive press travel.
    } else return motionFailure("motion.drive", "range", distance ?? null, "positive press travel in metres",
      "The press needs an authored distance or a measured throw.", [...path, "mechanism", "travel"]);
    // The fingertip leaves at release. A held press stays down until then.
    return {
      success: true,
      value: {
        articulation,
        input: {
          row,
          path,
          minimumJerk: true,
          keys: [
            { time: driveStart, travel: 0 },
            { time: holdEnd, travel: distance },
            ...(open > to ? [{ time: release, travel: distance }] : []),
            ...(back > open ? [{ time: props.end ?? "end", travel: 0 }] : []),
          ],
        },
      },
    };
  } else if (mechanism.type === "turn" && site.kind === "crank") {
    if (site.radius !== undefined && site.radius > 0) {
      // Positive crank radius.
    } else return motionFailure("motion.drive", "affordance", site.id, "a positive arm radius",
      "The grip needs the distance from the axle to the handle.", [...path, "target", "site"]);
    travel = mechanism.angle;
  } else if (
    mechanism.type === "turn" &&
    (site.kind === "knob" ||
    site.kind === "wheel")
  )
    travel = mechanism.angle;
  else if (mechanism.type === "slide" && site.kind === "slider" && mechanism.along !== "normal" &&
      typeof mechanism.travel !== "object")
    travel = mechanism.travel;
  else return motionFailure("motion.drive", "service", site.id, "a mechanism on the target's native axis",
    "The requested hand travel cannot be identified with this articulation.", [...path, "mechanism"]);
  return {
    success: true,
    value: {
      articulation,
      crankRadius: site.kind === "crank" ? site.radius : undefined,
      input: {
        row,
        path,
        minimumJerk: true,
        keys: [
          { time: driveStart, travel: 0 },
          { time: holdEnd, travel },
        ],
      },
    },
  };
}

interface IMechanism {
  readonly crankRadius?: number;
  readonly articulation: string;
  readonly input: IDriveInput;
}
