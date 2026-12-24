import {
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
import { motionFailure } from "../motion/motionFailure";
import type { ICustodyAction } from "./ICustodyAction";
import type { IFrameKey } from "./IFrameKey";
import type { IHold } from "./IHold";
import { prepareRigidPath } from "./prepareRigidPath";
import { selectLiftGrip } from "./selectLiftGrip";

/** Bind every carrier to the same world trajectory and publish one physical owner. */
export function prepareSharedCarry(
  context: ICustodyAction, request: Share, actions: readonly IHumanAction[],
  history: readonly IHold[], index: number, terminal: number,
): IAutoMovieResult<{ holds: IHold[]; custody: Reader.ICustody; consumed: Share[] }, IAutoMovieCompilerFinding, null> {
  const { props, rigs, row, base } = context;
  const { prop, holders } = request.props;
  const load = props.declarations.find((item) => item.id === prop);
  const start = row.interval.start;
  if (!load || load.fixed || load.held || load.worn || load.mounted || load.mate || load.tracks?.length ||
      start !== 0 || row.interval.end !== terminal)
    return motionFailure("motion.custody", "service", prop, "an independent load held throughout the performance",
      "The shared trajectory needs an acquisition or release.");
  const carriers = new Set(holders.map((g) => g.subject ?? row.performer));
  if (!carriers.has(row.performer)) return motionFailure("motion.custody", "reference", row.performer,
    "a holder of this load", "The acting performer has no grip.");
  const consumed: Share[] = [];
  const rows = new Map<string, Reader.IAction>();
  const keys: IFrameKey[] = [];
  for (const performer of carriers) {
    const matches = actions.flatMap((action) =>
      action.row.performer !== performer
        ? []
        : action.parts.flatMap((part) =>
            part.type === "custodyShare" && part.props.prop === prop
              ? [{ row: action.row, part }]
              : [],
          ),
    );
    const match = matches[0];
    if (
      !match ||
      matches.length !== 1 ||
      match.row.interval.start !== start ||
      match.row.interval.end !== terminal
    )
      return motionFailure("motion.custody", "conflict", performer, "one concurrent path on every holder",
        "The holder does not declare the shared interval.");
    const { frame, path, orientation, approach, recourse, holders: peers } = match.part.props;
    const times = new Map(
      match.row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
    );
    if (frame.type !== "world" || approach || recourse?.length || !path.length ||
        peers.length !== holders.length || peers.some((g, i) => {
          const grip = holders[i]!;
          return (g.subject ?? performer) !== (grip.subject ?? row.performer) || g.site !== grip.site ||
            g.side !== grip.side || g.along !== grip.along || g.freedom?.type !== grip.freedom?.type ||
            (g.freedom && g.freedom.type !== "fixed") || g.end !== undefined ||
            g.start === undefined || times.get(g.start) !== start;
        }))
      return motionFailure("motion.custody", "conflict", prop, "matching grips at the first world key",
        "The carriers need the same grip list and clock.");
    const place = Rigid.prepareCompose(frame.transform);
    if (consumed.length && path.length !== keys.length)
      return motionFailure("motion.custody", "conflict", prop, "identical load paths", "The key counts differ.");
    for (const [i, key] of path.entries()) {
      const time = times.get(key.time);
      if (
        time === undefined ||
        (i ? time <= keys[i - 1]!.time : time !== start) ||
        time > terminal
      )
        return motionFailure("motion.custody", "parameter", key.time, "strictly increasing load instants",
          "The shared path has a missing or collapsed interval.", ["path", i, "time"]);
      if ("type" in key.pose || key.against)
        return motionFailure("motion.custody", "service", prop, "rigid world keys",
          "A shared key requires a separate contact frame.", ["path", i]);
      const pose = place(key.pose);
      if ((!i &&
        !same(pose, load.frame)) || (orientation === "upright" &&
        (pose.rotation.x ||
        pose.rotation.z)) ||
          (consumed.length &&
            (time !== keys[i]!.time ||
            !same(pose, keys[i]!.pose))))
        return motionFailure("motion.custody", "conflict", prop, "one continuous world trajectory",
          "The key contradicts the placement or another carrier.", ["path", i]);
      if (!consumed.length) keys.push({ time, pose });
    }
    consumed.push(match.part);
    rows.set(performer, match.row);
  }
  const read = prepareRigidPath(keys)!;
  const holds: IHold[] = [];
  let custody: Reader.ICustody | undefined;
  for (const [i, grip] of holders.entries()) {
    const { side, site } = grip;
    const performer = grip.subject ?? row.performer;
    const action = rows.get(performer)!;
    const socket = side === "left" ? "gripLeft" : "gripRight";
    const rig = rigs.get(performer);
    const hand = rig?.sites.get(socket);
    const owner = base(performer, { filmSecond: start });
    const raw = props.sites.get(prop)?.get(site);
    if (!raw) return motionFailure("motion.custody", "affordance", site, "a measured grip on the load",
      "The holder has no such station.", ["holders", i, "site"]);
    if (!rig || !hand || hand.bone !== side + "Hand" || !owner)
      return motionFailure("motion.custody", "reference", performer, "a posed grip socket",
        "The carrier has no entered hand.", ["holders", i]);
    const handle = props.participants?.get(prop)?.affordances?.find(
      (a) => a.id === site,
    );
    const along = grip.along;
    if (along !== undefined && handle?.length !== undefined && handle.length > 0 &&
        Math.abs(along) > handle.length / 2) {
      return motionFailure(
        "motion.custody",
        "range",
        along,
        `an along offset within [-${(handle.length / 2).toFixed(3)}, ${(handle.length / 2).toFixed(3)}] m on ${site}`,
        "The requested along offset lies beyond the site's declared length.",
        ["holders", i, "along"],
        {
          termination: "infeasible",
          witness: {
            task: `sharedCarry:${site}:along`,
            measured: Math.abs(along),
            bound: handle.length / 2,
            unit: "m",
            signedSlack: handle.length / 2 - Math.abs(along),
          },
        },
      );
    }
    const priorSameSite = holders.slice(0, i).filter((g) => g.site === site);
    for (const other of priorSameSite) {
      const otherAlong = other.along;
      if (along === undefined && otherAlong === undefined) {
        return motionFailure(
          "motion.custody",
          "conflict",
          site,
          "a distinct free hand and station",
          "The hand or station is already occupied.",
          ["holders", i],
          {
            termination: "infeasible",
            witness: { task: `sharedCarry:${site}` },
          },
        );
      }
      const otherRig = rigs.get(other.subject ?? row.performer);
      const myBreadth = rig.measures?.get("handBreadth");
      const otherBreadth = otherRig?.measures?.get("handBreadth");
      if ((rig.human && (myBreadth === undefined || myBreadth <= 0)) ||
          (otherRig?.human &&
            (otherBreadth === undefined ||
            otherBreadth <= 0))) {
        return motionFailure(
          "motion.custody",
          "reference",
          performer,
          "measured handBreadth on carriers sharing a bar site",
          "Cannot verify hand separation along a shared bar site without measured hand breadth.",
          ["holders", i, "along"],
          {
            termination: "missingEvidence",
            witness: { task: `sharedCarry:${site}:handBreadth` },
          },
        );
      }
      const requiredSep = Math.max(myBreadth ?? 0, otherBreadth ?? 0);
      const separation = Math.abs((along ?? 0) - (otherAlong ?? 0));
      if (requiredSep > 0 ? separation < requiredSep : separation <= 0) {
        return motionFailure(
          "motion.custody",
          "conflict",
          site,
          `hands separated by at least ${requiredSep.toFixed(3)} m along ${site}`,
          `Shared bar holders on ${site} overlap (separation ${separation.toFixed(3)} m < ${requiredSep.toFixed(3)} m).`,
          ["holders", i, "along"],
          {
            termination: "infeasible",
            witness: {
              task: `sharedCarry:${site}:separation`,
              measured: separation,
              bound: requiredSep,
              unit: "m",
              signedSlack: separation - requiredSep,
            },
          },
        );
      }
    }
    if ([...history, ...holds].some((prior) =>
        prior.performer === performer && prior.grips.some((g) => g.side === side && g.end > start)))
      return motionFailure("motion.custody", "conflict", site, "a distinct free hand and station",
        "The hand or station is already occupied.", ["holders", i]);
    const stationed: Frame = along !== undefined && along !== 0
      ? Rigid.prepareCompose(raw)({
          position: { x: along, y: 0, z: 0 },
          rotation: Q.identity(),
        })
      : raw;
    const chosen = !grip.freedom && handle?.symmetry === "round"
      ? selectLiftGrip(
          { ...context, row: action },
          rig,
          side,
          owner,
          hand.frame,
          stationed,
          keys,
          false,
          handle.aperture,
          false,
          handle.aperture === undefined,
        )
      : undefined;
    if (
      chosen?.status === "missingEvidence" &&
      rig.human &&
      rig.skeleton &&
      rig.resolve
    )
      return motionFailure("motion.custody", "reference", chosen.target, "complete articulated bones for shared carry",
        chosen.reason, ["holders", i, "site"]);
    if (
      chosen?.status === "undecided" &&
      rig.human &&
      rig.skeleton &&
      rig.resolve
    )
      return motionFailure("motion.custody", "reach", site, "a grip reaching every shared pose",
        `No admitted attachment carries this station (${chosen.reason}).`, ["holders", i, "site"]);
    const local = chosen?.status === "admitted" ? chosen.handle : stationed;
    custody ??= { prop, carrier: performer, site: socket, bone: hand.bone, frame: Rigid.inverse(local),
      interval: { start, end: terminal }, moving: false };
    holds.push({
      index,
      performer,
      prop,
      requiredUntil: terminal,
      grips: [{ side, site, local, start, end: terminal }],
      paths: [
        {
          action: action.action,
          start,
          stop: terminal,
          at: (second) => read(second),
        },
      ],
    });
  }
  return { success: true, value: { holds, custody: custody!, consumed } };
}

type Share = Extract<IHumanAction.Part, { type: "custodyShare" }>;

function same(a: Frame, b: Frame): boolean {
  return V.equals(a.position, b.position) &&
    Q.angle(a.rotation, b.rotation) <= 1e-9;
}
