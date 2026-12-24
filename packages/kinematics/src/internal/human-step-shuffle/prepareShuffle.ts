import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanBase as Base,
  AutoMovieHumanSide as Side,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ISupportInput } from "../human-support/ISupportInput";
import { prepareFootwork } from "../human-support/prepareFootwork";
import { supportLength } from "../human-support/supportLength";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import { levelStepLift } from "./levelStepLift";

/** Translate the entered footprints without crossing the stance. */
export function prepareShuffle(
  input: ISupportInput,
  props: Extract<IHumanAction.Part, { type: "stepShuffle" }>["props"],
): ReturnType<typeof prepareFootwork> {
  const { root, bones, rig, row } = input;
  const { travel, count = 1, follow } = props;
  const fail = (field: string, reason: string, kind: string = "service") =>
    motionFailure(
      "motion.stepShuffle",
      kind,
      row.action,
      "a level shuffle with separated feet",
      reason,
      ["props", field],
    );
  if (
    props.turn ||
    props.pivot ||
    props.free ||
    props.lead ||
    !Number.isFinite(props.turn ?? 0)
  )
    return fail(props.pivot ? "pivot" : props.free ? "free" : props.lead ? "lead" : "turn",
      "Pivoting and switching the lead require a turning stance.");
  const left = bones[Index.leftFoot], right = bones[Index.rightFoot];
  const a = rigSite(rig, bones, "ballLeft"), b = rigSite(rig, bones, "ballRight");
  if (!left || !right || !a || !b || row.entryBase !== "standing")
    return fail("travel", "Both entered ankles and bearing points are required.", "base");
  const world = Rigid.preparePoint(root);
  const feet = { left: world(a.position), right: world(b.position) };
  const separation: Vector = V.subtract(
    world(left.worldPosition),
    world(right.worldPosition),
  );
  separation.y = 0;
  const lateral = Q.rotateVector(root.rotation, { x: 1, y: 0, z: 0 });
  const width: number = V.dot(separation, lateral);
  let delta: Vector;
  if ("type" in travel) {
    const distance = travel.length === undefined
      ? V.length(separation) / 2
      : supportLength(travel.length, rig, row.performer);
    if (distance === undefined || !(distance > 0 && Number.isFinite(distance)))
      return fail("travel", "A stance step needs a measured positive length.", "range");
    if (travel.direction === "left" || travel.direction === "right")
      delta =
        V.scale(lateral, travel.direction === "left" ? distance : -distance);
    else {
      const facing = Q.rotateVector(root.rotation, { x: 0, y: 0, z: 1 });
      const lead = V.dot(separation, facing);
      if (!lead)
        return fail("travel", "Forward travel requires a staggered stance.", "base");
      const sign = travel.direction === "forward"
        ? Math.sign(lead)
        : -Math.sign(lead);
      delta = V.scale(separation, sign * distance / V.length(separation));
    }
  } else delta = { x: travel.x, y: 0, z: travel.z };
  const distance: number = V.length(delta);
  if (!(distance > 0 && Number.isFinite(distance * count)))
    return fail("travel", "The horizontal displacement must be finite and nonzero.", "range");
  // AutoMovie 3c0be7ab40 locomotion-shuffle/chooseHumanShuffleFirst.ts.
  // Each level swing follows a chord. Check the smallest lateral separation
  // at either endpoint of the opening step, including an unpaired repeat.
  const first: Side = props.first ??
    (V.dot(separation, delta) < 0 ? "right" : "left");
  const other: Side = first === "left" ? "right" : "left";
  const opening: number = V.dot(lateral, delta) * (first === "left" ? 1 : -1);
  if (!(width > 0 && width + opening * (follow ? 1 : count) > 0))
    return fail("first", "The selected foot would cross the other ankle.", "support");
  const start = input.times.get(props.start), finish = input.times.get("step1");
  if (start === undefined || finish === undefined)
    return fail("start", "The first shuffle window is missing.", "timing");
  const times = new Map<string, number>([["start", start]]);
  const steps: Base.IFootfall<string>[] = [];
  for (let i: number = 0; i < count; ++i) {
    const from = i ? input.times.get("step" + i) : start;
    const to = input.times.get("step" + (i + 1));
    if (from === undefined || to === undefined)
      return fail("count", "Missing placed landing.", "timing");
    times.set("end", to);
    const sides: Side[] = follow ? [first, other] : [first];
    for (const side of sides) {
      const window = side === first ? props : follow!;
      const lift = input.times.get(window.start), land = input.times.get(window.end);
      if (lift === undefined || land === undefined)
        return fail("start", "Missing foot window.", "timing");
      const leave = "lift" + steps.length, time = "touch" + steps.length;
      times.set(leave, i ? from + (lift - start) : lift);
      times.set(time, land === finish ? to : i ? from + (land - start) : land);
      const position = V.addScaled(feet[side], delta, i + 1);
      position.y = root.position.y;
      steps.push({
        side,
        leave,
        time,
        slide: side === first ? props.slide : follow?.type === "drag",
        kept: true,
        target: {
          type: "world",
          transform: { position, rotation: root.rotation },
        },
      });
    }
  }
  const lift: number | undefined = levelStepLift(row);
  return prepareFootwork(
    { ...input, times },
    { start: "start", end: "end", steps, lift },
    { type: "stepShuffle", props },
  );
}
