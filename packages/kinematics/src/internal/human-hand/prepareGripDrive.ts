import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { handleWraps } from "../human-custody/handleWraps";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { MeetingFrames } from "../human-goals/MeetingFrames";
import { prepareReach } from "../human-goals/prepareReach";
import { motionFailure } from "../motion/motionFailure";

interface IGripDrive {
  arm: IGoalTrack;
  contacts: readonly Reader.IContact[];
}

export function prepareGripDrive(
  context: IGoalContext,
  meetings: MeetingFrames,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "gripDrive" }>["props"],
): IAutoMovieResult<IGripDrive, IAutoMovieCompilerFinding, null> {
  const { target, mechanism, effector, time, start, end, driveStart = time, holdEnd = "end", release = holdEnd } = props;
  const { performer, action } = row;
  const { side } = effector;
  const pressing = mechanism.type === "press" && effector.surface === "indexTip";
  if (!pressing && effector.surface !== "grip")
    return motionFailure("motion.grip", "service", effector.surface ?? "palm", "a measured grip socket",
      "This surface requires a separate contact solution.", ["effector", "surface"]);
  const close: number | undefined = row.instants.find((item) => item.name === time)?.filmSecond;
  const open: number | undefined = row.instants.find((item) => item.name === release)?.filmSecond;
  if (close === undefined || open === undefined || !(close < open))
    return motionFailure("motion.grip", "timing", release, "an ordered grip interval",
      "The grip must close before it opens.", ["release"]);
  const stop: number = Math.min(open, row.interval.end);
  if (close < stop && context.custody?.some((item) => item.carrier === performer && item.bone === `${side}Hand` &&
      item.interval.start < stop && item.interval.end > close))
    return motionFailure("motion.grip", "conflict", side, "a free operating hand",
      "The hand already carries a prop during this grip.", ["effector", "side"]);
  if (target.type === "world" && mechanism.type === "slide") {
    if (typeof mechanism.travel !== "number")
      return motionFailure("motion.grip", "affordance", action, "a joint with a travel coordinate",
        "A free frame cannot supply an articulation stop.", ["mechanism", "travel"]);
    const from = row.instants.find((item) => item.name === driveStart)?.filmSecond;
    const to = row.instants.find((item) => item.name === holdEnd)?.filmSecond;
    if (from === undefined || to === undefined || !(close <= from && from < to && to <= open))
      return motionFailure("motion.grip", "timing", holdEnd, "a positive stroke within the grip",
        "The hand must finish its stroke before release.", ["holdEnd"]);
    if (props.profile || props.speed !== undefined)
      return motionFailure("motion.grip", "service", action, "a scheduled minimum-jerk slide",
        "This slide requires a profile or pace binding.", ["mechanism"]);
    const axis = mechanism.along === "normal" ? { x: 0, y: mechanism.travel, z: 0 }
      : { x: mechanism.travel, y: 0, z: 0 };
    const position = Rigid.preparePoint(target.transform)(axis);
    if (!(Math.max(Math.abs(position.x), Math.abs(position.y), Math.abs(position.z)) <= Number.MAX_VALUE))
      return motionFailure("motion.grip", "range", action, "a representable slide endpoint",
        "The slide exceeds the coordinate range.", ["mechanism", "travel"]);
    // Parallel endpoint frames make the reach's rest-to-rest wrist path
    // also the exact straight, minimum-jerk path of its attached grip.
    const arm = prepareReach(context, meetings, row, { side, start, back: end, stages: [
      { type: "goal", start: time, end: driveStart, goal: { effector, target, align: "frame" } },
      { type: "goal", start: holdEnd, end: release, goal: { effector, align: "frame",
        target: { type: "world", transform: { position, rotation: target.transform.rotation } } } },
    ] });
    return arm.success ? { success: true, value: { arm: arm.value, contacts: [] } } : arm;
  }
  if (target.type !== "site" || target.entity === undefined || !context.props.drives?.has(target.entity))
    return motionFailure("motion.grip", "reference", action, "a site on a driven prop",
      "No articulation carries this target.", ["target"]);
  const prop: string = target.entity;
  // A handle rides its link. A joint's own site, in contrast, is its pivot
  // before travel (poseModel.moveSite). Apply its native travel once to
  // locate the moving grip on a knob or slider.
  const drives = context.props.drives;
  const carrier = context.props.carrier;
  const turn = mechanism.type === "turn" ? Q.prepareAxisAngle({ x: 0, y: 1, z: 0 }) : undefined;
  const radius: number | undefined = turn && drives.crankRadius(prop, target.site);
  const armOffset = radius === undefined ? undefined : { x: radius, y: 0, z: 0 };
  // A supplied rig can put its operating site on the driven link itself.
  // That frame includes travel already, unlike a fixed model pivot.
  const affordance = context.props.participants?.get(prop)?.affordances?.find((site) => site.id === target.site);
  const riding = affordance?.rides === target.site;
  let wrap: IAutoMovieQuaternion | undefined;
  if (mechanism.type === "swing" && !pressing && affordance?.kind === "handle" && affordance.symmetry === "none") {
    const rig = context.rigs.get(performer);
    const gripSite = rig?.sites.get(`${side === "left" ? "gripLeft" : "gripRight"}`);
    const fit = rig?.skeleton && rig.human ? prepareLimbFit(rig, `${side}Arm`) : null;
    if (rig?.skeleton && gripSite && fit) {
      const parent = Rigid.prepareParent(gripSite.frame);
      const elbow = Index[`${side}LowerArm`];
      const checks = [0, 0.5, 1].map((u) => {
        const filmSecond = close + (open - close) * u;
        return {
          frame: carrier?.(prop, target.site, { filmSecond }),
          actor: context.base(performer, { filmSecond }),
        };
      });
      const fitsAll = (rot: IAutoMovieQuaternion | undefined): boolean => {
        for (const { frame, actor } of checks) {
          const middle = actor?.bones?.[elbow];
          if (!frame || !actor?.bones || !middle) return false;
          const oriented = rot ? { position: frame.position, rotation: Q.multiply(frame.rotation, rot) } : frame;
          const wrist = parent(oriented);
          if (!fit(actor.root, actor.motion?.pose ?? { skeleton: rig.skeleton!.id, root: null, joints: [] },
            actor.bones, { point: wrist.position, rotation: wrist.rotation, reach: "exact",
              bend: Rigid.preparePoint(actor.root)(middle.worldPosition), contact: gripSite.frame.position },
            action).success) return false;
        }
        return true;
      };
      if (!fitsAll(undefined)) {
        // Strictly palm-inward wraps (4 cardinal + 1 closed-form forearm-aligned); never tilt off-normal.
        const identity = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
        const first = checks[0]!;
        const elbowPos = first.actor?.bones?.[elbow]
          ? Rigid.preparePoint(first.actor.root)(first.actor.bones[elbow]!.worldPosition) : undefined;
        for (const candidate of handleWraps(side, identity, { world: first.frame, elbow: elbowPos })) {
          if (fitsAll(candidate.rotation)) {
            wrap = candidate.rotation;
            break;
          }
        }
      }
    }
  }
  const moving: IGoalContext = !wrap && (mechanism.type === "swing" || riding) ? context : {
    ...context, props: { ...context.props, carrier(id, site, instant, selected) {
      const pivot = carrier?.(id, site, instant, selected);
      if (!pivot || id !== prop || site !== target.site) return pivot;
      if (mechanism.type === "swing" || riding)
        return wrap ? { position: pivot.position, rotation: Q.multiply(pivot.rotation, wrap) } : pivot;
      const root = carrier?.(id, undefined, instant, selected);
      const travel = root && drives.pose(id, instant, root)?.travels[target.site];
      if (travel === undefined) return undefined;
      // A crank's free handle orbits the axle while the grip keeps its facing.
      if (turn && armOffset) return {
        position: Rigid.preparePoint(pivot)(Q.rotateVector(turn(travel), armOffset)), rotation: pivot.rotation,
      };
      if (mechanism.type === "press")
        return { position: Rigid.preparePoint(pivot)({ x: 0, y: -travel, z: 0 }), rotation: pivot.rotation };
      return turn ? { position: pivot.position, rotation: Q.multiply(pivot.rotation, turn(travel)) }
        : { position: Rigid.preparePoint(pivot)({ x: travel, y: 0, z: 0 }), rotation: pivot.rotation };
    } },
  };
  const arm = prepareReach(moving, meetings, row, {
    side, start, back: end,
    ...(pressing ? { shape: "point" as const } : {}),
    stages: [{ type: "goal", start: time, end: release, touch: true,
      goal: { effector, target, align: pressing ? "contact" : "frame", track: "live" } }],
  });
  if (!arm.success) return arm;
  return { success: true, value: { arm: arm.value, contacts: close < stop ? [{
    performer, action, start: close, end: stop, counterpart: prop,
    ...(pressing ? { kind: "bear" as const, load: 0 } : { kind: "grip" as const }),
    part: `${side}Hand`, support: { kind: "prop", subject: prop, point: target.site, carries: false },
  }] : [] } };
}
