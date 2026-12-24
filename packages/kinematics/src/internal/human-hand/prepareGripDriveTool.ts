import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareRigidPath } from "../human-custody/prepareRigidPath";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { motionFailure } from "../motion/motionFailure";

/**
 * Mate a held tool's working socket to a driven fastener contact, follow the
 * fastener's angular turn and withdraw straight along the contact's +Y axis.
 */
export function prepareGripDriveTool(
  context: IGoalContext,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "gripDriveTool" }>["props"],
): IAutoMovieResult<IToolDriveTrack, IAutoMovieCompilerFinding, null> {
  const { target, tool, side, time, holdEnd, end, clearance } = props;
  const { performer, action } = row;
  if (clearance >= 0) {
    // Nonnegative clearance.
  } else return motionFailure("motion.grip", "range", clearance, "a nonnegative clearance in metres",
    "The tool approach clearance is invalid.", ["clearance"]);
  const times = new Map(
    row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const start = row.entry;
  const close = times.get(time);
  const open = times.get(holdEnd);
  const back = times.get(end);
  if (close !== undefined && open !== undefined && back !== undefined &&
      start < close && close < open && open < back) {
    // Ordered engage, turn and return instants.
  } else return motionFailure("motion.grip", "timing", end, "ordered engage, turn and return instants",
    "The tool must engage before turning and finish before returning.", ["end"]);
  const stop = Math.min(back, row.interval.end);
  const hand = `${side}Hand` as const;
  const custody = context.custody?.find((item) => item.prop === tool.prop && item.carrier === performer &&
    item.bone === hand && !item.moving && item.interval.start <= start && item.interval.end >= stop);
  if (!custody)
    return motionFailure("motion.grip", "reference", tool.prop, "a tool held by the operating hand",
      "The operating hand does not hold the named tool throughout the drive.", ["tool", "prop"]);
  const rig = context.rigs.get(performer);
  const grip = rig?.sites.get(side === "left" ? "gripLeft" : "gripRight");
  const toolSite = context.props.sites.get(tool.prop)?.get(tool.site);
  if (!rig || !grip || grip.bone !== hand || !toolSite)
    return motionFailure("motion.grip", "reference", tool.site, "a measured hand grip and tool working site",
      "The held tool or hand has no measured socket.", ["tool", "site"]);
  if (!context.props.drives?.has(target.entity))
    return motionFailure("motion.grip", "reference", target.entity, "a driven fastener prop",
      "No articulation carries this fastener target.", ["target", "entity"]);

  // W_tool_site = W_wrist * wristToTool => W_wrist = W_target * inverse(wristToTool).
  const wristToTool: Frame = Rigid.prepareCompose(grip.frame)(
    Rigid.prepareCompose(custody.frame)(toolSite),
  );
  const toWrist = Rigid.prepareParent(wristToTool);
  const resolveMountedProp = (
    id: string,
    instant: Reader.IInstant,
    seen: Set<string> = new Set(),
  ): Frame | undefined => {
    if (seen.has(id)) return undefined;
    seen.add(id);
    const t = instant.filmSecond;
    const left = instant.side === "left" ||
      (instant.side === undefined &&
      t === context.terminal);
    const active = context.custody?.find((item) => item.prop === id && !item.moving && item.bone === null &&
      (left ? item.interval.start < t && t <= item.interval.end : item.interval.start <= t && t < item.interval.end));
    if (!active) {
      const placed = context.props.placed?.(id, instant);
      return placed ?? context.declarations.get(id)?.frame;
    }
    const parent = resolveMountedProp(active.carrier, instant, seen);
    if (!parent) return undefined;
    const socket = context.props.drives?.has(active.carrier)
      ? context.props.drives.at(active.carrier, active.site, instant, parent)
      : (() => {
        const local = context.props.sites.get(active.carrier)?.get(active.site);
        return local && Rigid.prepareCompose(parent)(local);
      })();
    return socket && Rigid.prepareCompose(socket)(active.frame);
  };
  const readTarget = (instant: Reader.IInstant): Frame | undefined => {
    const root = resolveMountedProp(target.entity, instant);
    const driven = root &&
      context.props.drives?.at(target.entity, target.site, instant, root);
    return driven ??
      context.props.carrier?.(target.entity, target.site, instant);
  };
  const engageFrame = readTarget({ filmSecond: close });
  const releaseFrame = readTarget({ filmSecond: open, side: "left" });
  if (!engageFrame || !releaseFrame)
    return motionFailure("motion.grip", "reference", target.site, "a live fastener contact frame",
      "The fastener contact cannot be read at engagement or release.", ["target", "site"]);

  const handIndex = Index[hand];
  const elbowIndex = Index[`${side}LowerArm`];
  const wristOf = (actor: Reader.ISubject | undefined): Frame | undefined => {
    const bone = actor?.bones?.[handIndex];
    return actor && bone && Rigid.prepareCompose(actor.root)(Rigid.bone(bone));
  };
  const enteredSample = (context.traceEntry ?? context.base)(performer, {
    filmSecond: start,
    side: start > 0 ? "left" : "right",
  });
  if (enteredSample && "success" in enteredSample) return enteredSample;
  const finishSample = (context.traceEntry ?? context.base)(performer, {
    filmSecond: back,
    side: "left",
  });
  if (finishSample && "success" in finishSample) return finishSample;
  const entered = wristOf(enteredSample);
  const finish = wristOf(finishSample);
  if (!entered || !finish)
    return motionFailure("motion.grip", "reference", performer, "measured entry and return wrists",
      "The holding arm has no entered or return wrist.", [action, side]);

  const engageWrist = toWrist(engageFrame);
  const releaseWrist = toWrist(releaseFrame);
  const offset = {
    position: { x: 0, y: clearance, z: 0 },
    rotation: Q.identity(),
  };
  const approachKeys: { time: number; pose: Frame }[] = [
    { time: start, pose: entered },
  ];
  if (clearance > 0) {
    const staged = toWrist(Rigid.prepareCompose(engageFrame)(offset));
    const d = V.distance(entered.position, staged.position);
    if (d > 1e-12) {
      const arrival = start + (close - start) * (d / (d + clearance));
      approachKeys.push({ time: arrival, pose: staged });
    }
  }
  approachKeys.push({ time: close, pose: engageWrist });
  const approach = prepareRigidPath(approachKeys);

  const withdrawKeys: { time: number; pose: Frame }[] = [
    { time: open, pose: releaseWrist },
  ];
  if (clearance > 0) {
    const cleared = toWrist(Rigid.prepareCompose(releaseFrame)(offset));
    const d = V.distance(cleared.position, finish.position);
    if (d > 1e-12) {
      const leave = open + (back - open) * (clearance / (clearance + d));
      withdrawKeys.push({ time: leave, pose: cleared });
    }
  }
  withdrawKeys.push({ time: back, pose: finish });
  const withdraw = prepareRigidPath(withdrawKeys);
  if (!approach || !withdraw)
    return motionFailure("motion.grip", "timing", action, "positive approach and withdrawal intervals",
      "The tool approach or withdrawal path has zero duration.", [action, side]);

  const arm: IGoalTrack = {
    performer, action, held: tool.prop, limb: `${side}Arm`, start, end: stop,
    at(instant, owner) {
      const t = instant.filmSecond;
      if (t < start || t > stop) return { success: true, value: null };
      const middle = owner.bones?.[elbowIndex];
      if (!middle) return motionFailure("motion.grip", "reference", performer, "a posed elbow",
        "The holding arm has no bend reference.", [action, side]);
      const bend = Rigid.preparePoint(owner.root)(middle.worldPosition);
      let pose: Frame;
      if (t < close) pose = approach(t);
      else if (t > open) pose = withdraw(t);
      else {
        const live = readTarget(instant);
        if (!live) return motionFailure("motion.grip", "reference", target.site, "a live fastener contact",
          "The driven fastener frame disappeared during the turn.", [target.entity, target.site]);
        pose = toWrist(live);
      }
      return { success: true, value: {
        point: pose.position, rotation: pose.rotation, bend, reach: "exact",
        contact: wristToTool.position,
      } };
    },
  };
  return { success: true, value: { arm, contacts: [] } };
}

interface IToolDriveTrack {
  readonly arm: IGoalTrack;
  readonly contacts: readonly Reader.IContact[];
}
