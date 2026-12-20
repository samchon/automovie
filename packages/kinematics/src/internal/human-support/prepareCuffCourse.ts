import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanBase as Base,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IRetainedProps } from "../performance/retainedProps";
import type { ICuffCourse } from "./ICuffCourse";
import type { ISupportInput } from "./ISupportInput";
import { supportSwing } from "./supportSwing";

export function prepareCuffCourse(
  input: ISupportInput,
  parts: readonly IHumanAction.Part[],
  contacts: readonly Base.ISupportContact<string>[],
  retained?: IRetainedProps,
): IAutoMovieResult<ICuffCourse | undefined, IAutoMovieCompilerFinding, null> {
  const { rig, bones, root, times } = input;
  const absent = { success: true, value: undefined } as const;
  if (!rig.human || !retained) return absent;
  const bearings = contacts.filter((c) => c.effector.type === "held");
  const first = bearings[0];
  if (first?.effector.type !== "held") return absent;
  const { prop, site } = first.effector;
  const body = retained.participants?.get(prop);
  const cuff = body?.affordances?.find((a) => a.kind === "circular-aperture");
  if (!body || !cuff) return absent;
  const fail = (reason: string, kind: string = "reference") =>
    motionFailure("motion.support", kind, prop, "a measured arm through a cuff above a round handle", reason);
  const grasp = parts.find((p) => p.type === "gripOn" && p.props.target.entity === prop);
  if (grasp?.type !== "gripOn" || grasp.props.target.type !== "site") return fail("Missing supporting hand.");
  const { side, target } = grasp.props;
  const suffix = side === "left" ? "Left" : "Right";
  const palm = rig.sites.get("palm" + suffix), grip = rig.sites.get("grip" + suffix);
  const shoulder = bones[Index[`${side}UpperArm`]];
  const joint = bones[Index[`${side}LowerArm`]];
  const hand = bones[Index[`${side}Hand`]];
  const sites = retained.sites.get(prop);
  const tip = site && sites?.get(site);
  const aperture = sites?.get(cuff.id);
  const bar = body.affordances?.find((a) => a.id === target.site);
  const axis = sites?.get(target.site);
  const start = first.end && times.get(first.end);
  if (!tip || !aperture || !axis || !palm || !grip || !shoulder || !joint || !hand ||
      palm.bone !== side + "Hand" || grip.bone !== palm.bone || typeof start !== "number" ||
      bar?.kind !== "handle" || bar.symmetry !== "round" || !bar.aperture || !bar.length ||
      !(0 < bar.aperture && bar.aperture < bar.length && Number.isFinite(bar.length)))
    return fail("The arm, handle or cuff has no measured frame.");
  // Rest the palm along the bar, one handle radius inside the open end.
  // The half turn about X+Z reverses the palm normal and points the
  // fingers down the handle. The thumb clears the side of the cylinder.
  const inward = Rigid.prepareLocalPoint(axis)(aperture.position).x;
  const sign = inward < 0 ? 1 : -1;
  const contact: Frame = Rigid.prepareCompose(axis)({
    position: { x: sign * (bar.length - bar.aperture) / 2, y: bar.aperture / 2, z: 0 },
    rotation: { x: Math.SQRT1_2, y: 0, z: sign * Math.SQRT1_2, w: 0 },
  });
  const wrist = Rigid.prepareParent(palm.frame)(contact);
  const handle = Rigid.prepareCompose(wrist)(grip.frame);
  const lower = V.distance(hand.worldPosition, joint.worldPosition);
  const upper = V.distance(shoulder.worldPosition, joint.worldPosition);
  const line = V.subtract(aperture.position, wrist.position);
  const axisUp = Q.rotateVector(aperture.rotation, { x: 0, y: 1, z: 0 });
  const rise = V.dot(line, axisUp);
  const radial = V.addScaled(line, axisUp, -rise);
  const square = lower * lower - V.dot(radial, radial);
  if (!(rise > 0 && square > rise * rise && upper > 0 && Number.isFinite(lower + upper)))
    return fail("The aperture must lie between the wrist and elbow.", "reach");
  // Centre the elbow above the opening. Extending the wrist-to-cuff
  // line past the ring would drive the upper arm into its back edge.
  const elbow = V.addScaled(aperture.position, axisUp, Math.sqrt(square) - rise);
  // The cuff and grip are on the same rigid body. Transport the pole
  // with the sampled grip, including after the terminal plant.
  const pole = Rigid.prepareLocalPoint(handle)(elbow);
  const transfers: ICuffCourse["transfers"][number][] = [];
  const knots = [start];
  const parent = Rigid.prepareParent(tip);
  let from = Rigid.prepareCompose(body.frame)(tip);
  for (let i = 1; i < bearings.length; ++i) {
    const before = bearings[i - 1]!, after = bearings[i]!;
    const leave = times.get(before.end ?? "end"), land = times.get(after.start ?? "start");
    const next = after.target && input.station(after.target)?.frame;
    const lift = before.lift ?? after.lift;
    if (!next || leave === undefined || land === undefined || lift === undefined)
      return fail("Missing cuff departure or landing.");
    const swing = supportSwing(from, next, leave, land, lift);
    if (!swing) return fail("The cuff clearance or interval is invalid.", "range");
    transfers.push({ start: leave, end: land, at: (second) => parent(swing(second).frame) });
    knots.push(leave, land);
    from = next;
  }
  function at(second: number): Frame {
    let lo = 0, hi = transfers.length;
    while (lo < hi) {
      const i = Math.floor((lo + hi) / 2);
      if (transfers[i]!.start <= second) lo = i + 1;
      else hi = i;
    }
    return lo ? transfers[lo - 1]!.at(second) : body!.frame;
  }
  return { success: true, value: { prop, handle, start, knots, transfers, at, upper, elbow,
    shoulder: Q.rotateVector(root.rotation, shoulder.worldPosition),
    forward: Q.rotateVector(root.rotation, { x: 0, y: 0, z: 1 }),
    bend: (_instant, _owner, frame) => Rigid.preparePoint(frame)(pole),
  } };
}
