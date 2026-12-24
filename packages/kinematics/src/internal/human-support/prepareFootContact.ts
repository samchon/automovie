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
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { poseCurve } from "../human-action/poseCurve";
import { motionFailure } from "../motion/motionFailure";
import type { ISupportInput } from "./ISupportInput";
import { supportSocket } from "./supportSocket";
import { supportSwing } from "./supportSwing";

export function prepareFootContact(
  input: ISupportInput,
  part: Extract<IHumanAction.Part, { type: "footPlant" | "footSlide" }>,
  initial: Frame,
  start: number,
  end: number,
): IAutoMovieResult<IFootContact, IAutoMovieCompilerFinding, null> {
  const { row, rig, bones, root } = input;
  const { performer, action, interval } = row;
  const { side } = part.props;
  const body = `${side}Foot` as const;
  const point = (part.type === "footSlide" ? part.props.part : part.props.point) ??
    "sole";
  const socket = supportSocket(
    rig,
    bones,
    body,
    point + (side === "left" ? "Left" : "Right"),
  );
  const fail = (field: string, reason: string, kind = "parameter") =>
    motionFailure(
      "motion." + part.type,
      kind,
      action,
      "a measured bearing on the action clock",
      reason,
      ["props", field],
    );
  if (!socket) return fail("side", "Missing foot socket.", "reference");
  const contact = socket.position;
  const entry = Rigid.preparePoint(initial)(contact);
  const support = input.entry.find((c) => c.part === body)?.support ??
    { kind: "ground" as const, height: root.position.y };
  const window: Reader.IContact = {
    performer,
    action,
    part: body,
    start,
    end,
    counterpart: null,
    socket: { type: "point", point: contact },
    support,
    kind: "plant",
  };
  const contacts: Reader.IContact[] = [];
  const knots = [interval.start, start, end, input.end];
  const zero: Vector = { x: 0, y: 0, z: 0 };
  if (part.type === "footSlide") {
    const { along } = part.props;
    if (along.y !== 0 || !Number.isFinite(V.length(along)) || support.kind !== "ground" ||
        (support.frame &&
          (support.frame.rotation.x ||
          support.frame.rotation.z)))
      return fail("along", "The slide must stay in the horizontal support plane.");
    const position = V.add(
      initial.position,
      Q.rotateVector(root.rotation, along),
    );
    const swing = supportSwing(
      initial,
      { ...initial, position },
      start,
      end,
      0,
    );
    if (!swing)
      return fail("along", "Unrepresentable slide velocity.", "range");
    if (interval.start < start)
      contacts.push({ ...window, start: interval.start, end: start });
    contacts.push({ ...window, kind: "bear" });
    if (end < input.end)
      contacts.push({ ...window, start: end, end: input.end });
    return {
      success: true,
      value: {
        contacts,
        knots,
        highest: initial.position.y,
        lowest: initial.position.y,
        at: (second) => ({
          ...swing(second),
          contact,
          planted: second <= start || second >= end,
        }),
      },
    };
  }
  const { target, turns, press, track, freedom, fall } = part.props;
  if (
    press ||
    freedom ||
    track === "live" ||
    (fall !== undefined &&
    fall !== 0)
  )
    return fail("target", "This contact needs a live or compliant support law.", "service");
  const surface = target && input.station(target);
  if (target && !surface)
    return fail("target", "Missing bearing frame.", "reference");
  const pivot = surface?.frame.position ?? entry;
  const rotation = surface
    ? Q.multiply(
        Q.multiply(surface.frame.rotation, { x: 0, y: 0, z: 1, w: 0 }),
        Q.inverse(socket.rotation),
      )
    : initial.rotation;
  const base: Frame = {
    rotation,
    position: V.subtract(pivot, Q.rotateVector(rotation, contact)),
  };
  const approach = interval.start < start &&
    supportSwing(initial, base, interval.start, start, 0);
  const release = end < input.end &&
    fall !== 0 &&
    supportSwing(base, initial, end, input.end, 0);
  if (
    approach === undefined ||
    release === undefined ||
    !Number.isFinite(V.length(base.position))
  )
    return fail("target", "Unrepresentable ankle travel.", "range");
  contacts.push({
    ...window,
    support: surface?.support ?? support,
    kind: turns?.length ? "pivot" : "plant",
  });
  const keys = new Map<number, { yaw: number; rise: number }>();
  let previous = start;
  for (const turn of turns ?? []) {
    const time = input.times.get(turn.time);
    const { rise = 0, yaw = 0 } = turn;
    if (time === undefined || time < previous || time > end || !Number.isFinite(yaw) || !Number.isFinite(rise) ||
        (keys.has(time) &&
          (keys.get(time)!.yaw !== yaw ||
          keys.get(time)!.rise !== rise)))
      return fail("turns", "Expected ordered finite foot turns.");
    keys.set(time, { yaw, rise });
    knots.push(time);
    previous = time;
  }
  if (keys.size && !keys.has(start))
    return fail("turns", "A turn must begin at the plant.");
  const angles = (field: "yaw" | "rise", sign: number) => poseCurve(
    [...keys].map(([second, value]) => ({
      second,
      value: sign * value[field],
      stop: true,
    })),
  );
  const yaw = keys.size && angles("yaw", side === "left" ? 1 : -1);
  const pitch = keys.size && angles("rise", point === "heel" ? -1 : 1);
  const up: Vector = { ...zero, y: 1 };
  const lateral: Vector = { ...zero, x: 1 };
  const heading = Q.prepareAxisAngle(up);
  const rocker = Q.prepareAxisAngle(lateral);
  if (
    yaw &&
    pitch &&
    !Number.isFinite((yaw.speed + pitch.speed) * V.length(contact))
  )
    return fail("turns", "Unrepresentable ankle velocity.", "range");
  // Perry and Burnfield, Gait Analysis, 2nd ed., heel and forefoot rockers.
  // The bearing is fixed. Ankle velocity is angular velocity crossed with the
  // vector from the pivot to the ankle, including the yawed pitch axis.
  const radius = keys.size ? V.length(contact) : 0;
  return { success: true, value: {
    contacts, knots,
    highest: Math.max(initial.position.y, keys.size ? pivot.y + radius : base.position.y),
    lowest: Math.min(initial.position.y, keys.size ? pivot.y - radius : base.position.y),
    at(second, left) {
      if (approach && second < start)
        return { ...approach(second), planted: false, contact: undefined };
      if (release && second > end)
        return { ...release(second), planted: false, contact: undefined };
      if (!yaw || !pitch)
        return { frame: base, velocity: zero, planted: true, contact };
      const y = yaw.at(second, left), x = pitch.at(second, left);
      const turn = Q.multiply(rotation, heading(y.value));
      const attitude = Q.multiply(turn, rocker(x.value));
      const offset = V.scale(Q.rotateVector(attitude, contact), -1);
      const omega = V.addScaled(V.scale(Q.rotateVector(rotation, up), y.rate * Q.DEG2RAD),
        Q.rotateVector(turn, lateral), x.rate * Q.DEG2RAD);
      return { frame: { rotation: attitude, position: V.add(pivot, offset) },
        velocity: V.cross(omega, offset), planted: true, contact };
    },
  } };
}

interface IFootContact {
  contacts: Reader.IContact[];
  knots: number[];
  highest: number;
  lowest: number;
  at(second: number, left: boolean): {
    frame: Frame;
    velocity: Vector;
    planted: boolean;
    contact: Vector | undefined;
  };
}
