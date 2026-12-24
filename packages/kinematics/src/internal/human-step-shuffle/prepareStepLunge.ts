import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanBase as Base,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ISupportInput } from "../human-support/ISupportInput";
import { prepareFootwork } from "../human-support/prepareFootwork";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import { levelStepLift } from "./levelStepLift";

/** Step the leading foot forward into a lunge and optionally recover it back to entry. */
export function prepareStepLunge(
  input: ISupportInput,
  props: Extract<IHumanAction.Part, { type: "stepLunge" }>["props"],
): ReturnType<typeof prepareFootwork> {
  const { root, bones, rig, row } = input;
  const { side, travel } = props;
  const fail = (field: string, reason: string, kind: string = "service") =>
    motionFailure(
      "motion.stepLunge",
      kind,
      row.action,
      "a level forward lunge from standing",
      reason,
      ["props", field],
    );
  if (!(travel > 0 && Number.isFinite(travel)))
    return fail("travel", "The lunge travel must be finite and positive.", "range");
  const left = bones[Index.leftFoot], right = bones[Index.rightFoot];
  const ball = rigSite(rig, bones, side === "left" ? "ballLeft" : "ballRight");
  if (!left || !right || !ball || row.entryBase !== "standing")
    return fail("side", "Both entered ankles and bearing points are required.", "base");
  const start = input.times.get(props.start);
  const land = input.times.get(props.time);
  const back = props.back === undefined
    ? undefined
    : input.times.get(props.back);
  if (
    start === undefined ||
    land === undefined ||
    !(row.interval.start <= start &&
    start < land &&
    land <= input.end)
  )
    return fail("time", "The lunge needs an ordered departure and landing inside the action.", "timing");
  if (
    props.back !== undefined &&
    (back === undefined ||
    !(land < back &&
    back <= input.end))
  )
    return fail("back", "The lunge recovery must follow the landing inside the action.", "timing");
  const leave: number | undefined = props.recover === undefined
    ? land
    : input.times.get(props.recover);
  if (
    props.recover !== undefined &&
    (leave === undefined ||
    back === undefined ||
    !(land <= leave &&
    leave < back))
  )
    return fail("recover", "Recovery must begin at or after landing and before the return.", "timing");

  const forward: Vector = Q.rotateVector(root.rotation, { x: 0, y: 0, z: 1 });
  const origin: Vector = Rigid.preparePoint(root)(ball.position);
  origin.y = root.position.y;
  const lunged: Vector = V.addScaled(origin, forward, travel);
  lunged.y = root.position.y;

  const times = new Map<string, number>([
    ["lungeStart", start],
    ["lungeLeave", start],
    ["lungeLand", land],
    ["lungeEnd", back ?? land],
  ]);
  const steps: Base.IFootfall<string>[] = [
    {
      side,
      leave: "lungeLeave",
      time: "lungeLand",
      kept: true,
      target: {
        type: "world",
        transform: { position: lunged, rotation: root.rotation },
      },
    },
  ];
  if (back !== undefined) {
    times.set("returnLeave", leave!);
    times.set("returnLand", back);
    steps.push({
      side,
      leave: "returnLeave",
      time: "returnLand",
      kept: true,
      target: {
        type: "world",
        transform: { position: origin, rotation: root.rotation },
      },
    });
  }
  const lift: number | undefined = levelStepLift(row);
  return prepareFootwork(
    { ...input, times },
    { start: "lungeStart", end: "lungeEnd", steps, lift },
    { type: "stepLunge", props },
  );
}
