import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { holdOf } from "../contact-resting/holdOf";
import { holderLink } from "../frame-owners/holderLink";
import type { ITimed } from "../leg-solving/ITimed";
import type { IRootSection } from "../root-carrying/IRootSection";
import { isRootAsked } from "../root-carrying/isRootAsked";
import { overlapInTime } from "../schedule-setting/overlapInTime";

/**
 * Whether a frame keeps its place in the world all along an interval, as far as the
 * declaration tells it before anything is worked out.
 *
 * It says no wherever something may move the frame: a joint between it and the root, a way,
 * a base, a goal for the root, the mass of a body that nothing fixes, a hold whose value
 * changes, or a bearer that moves itself. A thing without joints stands on what bears it.
 */
export function isFrameStanding(
  scene: IScene,
  frame: IAutoMovieResolvedFrame,
  interval: IAutoMovieMotionInterval,
): boolean {
  let byBody: Map<number, IRootSection[]> | undefined;
  const sectionsOf = (body: number): readonly IRootSection[] => {
    if (byBody === undefined) {
      byBody = new Map();
      for (let i: number = 0; i < scene.sections.length; ++i) {
        const one: IRootSection = scene.sections[i]!;
        let list = byBody.get(one.body);
        if (list === undefined) {
          list = [];
          byBody.set(one.body, list);
        }
        list.push(one);
      }
    }
    return byBody.get(body) ?? EMPTY_SECTIONS;
  };
  return checkFrame(scene, frame, interval, sectionsOf);
}

function checkFrame(
  scene: IScene,
  frame: IAutoMovieResolvedFrame,
  interval: IAutoMovieMotionInterval,
  sectionsOf: (body: number) => readonly IRootSection[],
): boolean {
  if (frame.type === "fixed") return isLinkStanding(scene, frame, interval, sectionsOf);
  if (frame.type === "loose" || frame.rule.type === "mass") return false;
  // A frame at another moment is one place, whatever its body does.
  if (frame.rule.type === "held") return true;
  const { staging: { bodies }, schedule: { seconds } } = scene.timed;
  if (frame.rule.type === "delayed") {
    const wait: number = frame.rule.seconds;
    const ago = (second: number): number =>
      Math.max(seconds[0]!, second - wait);
    return checkFrame(scene, frame.of[0]!, {
      start: ago(interval.start),
      end: ago(interval.end),
    }, sectionsOf);
  }
  return (
    frame.of.every((one) => checkFrame(scene, one, interval, sectionsOf)) &&
    // A place on a surface moves with the body that has the surface.
    Array.from(frame.bodies).every((body) =>
      bodies[body]!.rig.links.every((_, link) => isLinkStanding(scene, { body, link }, interval, sectionsOf)),
    )
  );
}

/** What tells whether something moves. */
interface IScene {
  /** The staging at its seconds. */
  readonly timed: ITimed;

  /** What gives each root its place, with the bases. */
  readonly sections: readonly IRootSection[];

  /** Number of the statement that asks. It moves nothing that it asks about. */
  readonly statement: number;
}

const EMPTY_SECTIONS: readonly IRootSection[] = [];

function isLinkStanding(
  scene: IScene,
  { body, link }: { readonly body: number; readonly link: number },
  interval: IAutoMovieMotionInterval,
  sectionsOf: (body: number) => readonly IRootSection[],
): boolean {
  if (body === -1) return true;
  const { timed, statement } = scene;
  const { staging } = timed;
  const { rig, fixed } = staging.bodies[body]!;
  for (let one: number = link; one > 0; one = rig.links[one]!.parent)
    if (
    rig.links[one]!.count >
    0
  )
    return false;
  if (isRootAsked(timed, body, interval, statement)) return false;
  return sectionsOf(body).every((
    { interval: own, by, holder },
  ): boolean => {
    if (!overlapInTime(own, interval)) return true;
    if (by === "base" || typeof by === "object") return false;
    // A body with joints that nothing fixes is moved by its mass, also over what bears it.
    if (
      by === "rest" && !fixed && (holder === -1 || rig.coordinates.length > 0)
    )
      return false;
    const relation: number = by === "rest" ? holder : by;
    // What the asking contact itself will bear is not moved before it.
    if (relation === -1 || relation === statement) return true;
    const bearer: ReturnType<typeof holderLink> = holderLink(staging, body, relation);
    return (
      bearer !== null &&
      isHoldSteady(staging, relation) &&
      isLinkStanding(scene, bearer, {
        start: Math.max(own.start, interval.start),
        end: Math.min(own.end, interval.end),
      }, sectionsOf)
    );
  });
}

/** Whether no held value of a relation changes over time. */
function isHoldSteady(
  staging: IAutoMovieResolvedStaging,
  relation: number,
): boolean {
  const hold: ReturnType<typeof holdOf> = holdOf(staging, relation);
  return AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.every((name) => {
    const direction: (typeof hold)[typeof name] = hold[name];
    return direction?.type !== "held" || typeof direction.value === "number";
  });
}
