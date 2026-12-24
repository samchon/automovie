import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryKeyframeSearch as Search,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { ITravelClock } from "./ITravelClock";
import type { ITravelEntry } from "./ITravelEntry";
import type { ITravelLeg } from "./ITravelLeg";
import type { ITravelPose } from "./ITravelPose";
import type { ITravelTrack } from "./ITravelTrack";
import { carryArms } from "./carryArms";
import { prepareStepTrack } from "./prepareStepTrack";
import { prepareTravelLeg } from "./prepareTravelLeg";
import { prepareTravelTurn } from "./prepareTravelTurn";
import { prepareWalkLeg } from "./prepareWalkLeg";
import { prepareWalkMass } from "./prepareWalkMass";
import { prepareWalkTrack } from "./prepareWalkTrack";

export function prepareTravelTrack(
  clock: ITravelClock,
  rig: IRig,
  entryPose?: ITravelEntry,
): IAutoMovieResult<ITravelTrack, Registry.IRelative<string>, null> {
  if (!rig.human || !rig.skeleton || !rig.resolve)
    return motionFailure("motion.travel", "service", null, "a measured standing Human rig",
      "Foot contact needs the rest joints of both legs.");
  const bones: IAutoMovieResolvedBones = rig.resolve({
    skeleton: rig.skeleton.id,
    root: null,
    joints: [],
  });
  if (!clock.spans) return carry(clock, rig, bones, entryPose);
  const tracks: { start: number; track: ITravelTrack }[] = [];
  const knots = new Map<number, number>();
  const footfalls: ITravelTrack["footfalls"][number][] = [];
  let start = 0;
  for (const [index, span] of clock.spans.entries()) {
    const result = carry(span, rig, bones, index === 0 ? entryPose : undefined);
    if (!result.success) return result;
    tracks.push({ start, track: result.value });
    knots.set(start, 0);
    for (const step of span.footfalls) {
      knots.set(start + step.leave, step.leave);
      knots.set(start + step.time, step.time);
    }
    for (const fall of result.value.footfalls)
      footfalls.push({ ...fall, time: start + fall.time });
    start += span.seconds;
  }
  const after = Search.prepareFirstAfter(
    tracks.length,
    (i) => tracks[i]!.start,
  );
  return {
    success: true,
    value: {
      footfalls,
      at(t) {
        const span = tracks[Math.max(0, after(t) - 1)]!;
        return span.track.at(knots.get(t) ?? t - span.start);
      },
    },
  };
}

/** One route, with the arms carried as its gait declares. */
function carry(
  clock: ITravelClock,
  rig: IRig,
  bones: IAutoMovieResolvedBones,
  entryPose?: ITravelEntry,
): ReturnType<typeof prepareTravelTrack> {
  const track: ReturnType<typeof prepareTravelTrack> = bind(
    clock,
    rig,
    bones,
    entryPose,
  );
  return track.success ? carryArms(clock, rig, track.value) : track;
}

function bind(
  clock: ITravelClock,
  rig: IRig,
  bones: IAutoMovieResolvedBones,
  entryPose?: ITravelEntry,
): ReturnType<typeof prepareTravelTrack> {
  if (!clock.footfalls.length) {
    const left = prepareTravelLeg(clock, bones, "left");
    const right = prepareTravelLeg(clock, bones, "right");
    if (!left || !right)
      return motionFailure("motion.travel", "reach", clock.advance, "standing legs spanning the step",
        "Cannot establish two measured leg chains with vertical reach throughout the step.",
        ["props", "steps", "length"]);
    const zero: Vector = { x: 0, y: 0, z: 0 };
    const root = entryPose?.root ?? clock.entry;
    const pose: ITravelPose = {
      root: { position: V.copy(root.position), rotation: Q.copy(root.rotation) },
      velocity: zero,
      angularVelocity: zero,
      joints: [],
      limbs: {
        leftLeg: {
          point: entryPose
            ? V.copy(entryPose.ankles.left.position)
            : V.add(root.position, Q.rotateVector(root.rotation, left.ankle)),
          rotation: entryPose
            ? Q.copy(entryPose.ankles.left.rotation)
            : Q.copy(root.rotation),
          bend: V.add(root.position, Q.rotateVector(root.rotation, left.pole)),
          reach: "exact",
          planted: true,
        },
        rightLeg: {
          point: entryPose
            ? V.copy(entryPose.ankles.right.position)
            : V.add(root.position, Q.rotateVector(root.rotation, right.ankle)),
          rotation: entryPose
            ? Q.copy(entryPose.ankles.right.rotation)
            : Q.copy(root.rotation),
          bend: V.add(root.position, Q.rotateVector(root.rotation, right.pole)),
          reach: "exact",
          planted: true,
        },
      },
    };
    return { success: true, value: { footfalls: [], at: () => pose } };
  }
  if (clock.turn) return prepareTravelTurn(clock, bones, clock.turn, entryPose);
  const left: ITravelLeg | null = prepareTravelLeg(clock, bones, "left");
  const right: ITravelLeg | null = prepareTravelLeg(clock, bones, "right");
  if (!left || !right)
    return motionFailure("motion.travel", "reach", clock.advance, "standing legs spanning the step",
      "Cannot establish two measured leg chains with vertical reach throughout the step.",
      ["props", "steps", "length"]);
  if (!clock.continuous)
    return prepareStepTrack(clock, rig, bones, { left, right }, entryPose);
  const measured = {
    left: prepareWalkLeg(rig, bones, "left"),
    right: prepareWalkLeg(rig, bones, "right"),
  };
  if (!measured.left || !measured.right)
    return motionFailure("motion.travel", "reach", clock.advance, "standing legs spanning the step",
      "Cannot establish two measured leg chains.", ["props", "steps", "length"]);
  const legs = { left: measured.left, right: measured.right };
  return prepareWalkTrack(
    clock,
    legs,
    prepareWalkMass(rig, bones, legs),
    entryPose,
  );
}
