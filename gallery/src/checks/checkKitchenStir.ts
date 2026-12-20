import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { strict as assert } from "node:assert";

import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "../scenes/package/SceneArchetype";
import type { checkSceneTakes } from "./checkSceneTakes";
import { requireSceneResult } from "./requireSceneResult";

/** The arm planner's material contact bound, metres. */
const HOLD: number = 0.001;

/** Samples a second for the counterexample search. */
const RATE: number = 120;

/**
 * Check the cook's whole kitchen chain on every take: the spoon taken up,
 * stirred inside the pan, laid in the tray and left there.
 *
 * Scenarios, on every published take:
 *
 * 1. The cook performs every authored action in order: pickUp, useTool,
 *    putDown, wipe and stand.
 * 2. From the pickup's end to the put-down's start the spoon's grip keeps its
 *    place in the holding hand within the arm planner's one millimetre.
 * 3. From the stir's `ready` to its `recover` the spoon's working face stays
 *    inside the pan: above its floor, below its rim and within its inner
 *    radius.
 * 4. The spoon rests where it was put down until the take ends.
 *
 * Each is read at every 120 Hz sample and every action event; samples search
 * for counterexamples and prove nothing between them.
 */
export namespace checkKitchenStir {
  /** The played takes it reads: every published take. */
  export const READERS: readonly checkSceneTakes.IReader[] = [
    { scene: "kitchen-prep-and-clear", takes: [0, 1, 2, 3], read },
  ];

  /** The cook's authored chain. */
  export const CHAIN: readonly string[] = ["pickUp", "useTool", "putDown", "wipe", "stand"];
}

function read(played: checkSceneTakes.IPlayed): void {
  const { performance, composition } = played;
  const label: string = played.take.label;
  const segments: readonly IAutoMovieMotionHumanSegment[] = performance.segments("cook");
  assert.deepEqual(segments.map(({ name }) => name), checkKitchenStir.CHAIN, `${label}: the cook's chain`);
  const [pickUp, stir, putDown] = segments as [IAutoMovieMotionHumanSegment, IAutoMovieMotionHumanSegment, IAutoMovieMotionHumanSegment];
  assert(pickUp.end <= stir.entryTime, `${label}: the spoon is taken before the stir`);
  const event = (name: string): number => {
    const found = stir.motion.events.find((candidate) => candidate.name === name);
    assert(found, `${label}: the stir has ${name}`);
    return stir.offset + found.time;
  };
  const ready: number = event("ready");
  const recover: number = event("recover");
  assert(ready < recover, `${label}: the stir works between ready and recover`);

  const bones: (t: number) => IAutoMovieResolvedBones = performance.bones("cook");
  const grip = performance.site("spoon", "grip");
  const face = performance.site("spoon", "face");
  const spoon: (t: number) => IAutoMovieRigidTransform = performance.prop("spoon");

  // The holding hand is the one nearer the grip when the pickup ends.
  const hand: "leftHand" | "rightHand" = (["leftHand", "rightHand"] as const).reduce((a, b) =>
    distanceToGrip(a, pickUp.end) <= distanceToGrip(b, pickUp.end) ? a : b);
  function local(time: number): IAutoMovieVector3 {
    const bone = bones(time)[AutoMovieGeometryBoneIndex[hand]]!;
    return AutoMovieGeometryQuaternion.rotateVector(
      AutoMovieGeometryQuaternion.inverse(bone.worldRotation),
      AutoMovieGeometryVector3.subtract(requireSceneResult(grip(time)).position, bone.worldPosition),
    );
  }
  function distanceToGrip(bone: "leftHand" | "rightHand", time: number): number {
    return AutoMovieGeometryVector3.distance(
      bones(time)[AutoMovieGeometryBoneIndex[bone]]!.worldPosition,
      requireSceneResult(grip(time)).position,
    );
  }

  const socket: IAutoMovieVector3 = local(pickUp.end);
  for (const time of samples(pickUp.end, putDown.offset, segments)) {
    const drift: number = AutoMovieGeometryVector3.distance(local(time), socket);
    assert(
      drift <= HOLD,
      `${label}: the spoon's grip slips ${(drift * 1000).toFixed(3)} mm in the ${hand} at ${time} s`,
    );
  }

  const floor: IAutoMovieVector3 = requireSceneResult(performance.site("pan", "inside")(stir.entryTime)).position;
  const rim: IAutoMovieVector3 = requireSceneResult(performance.site("pan", "rim")(stir.entryTime)).position;
  const width: number = innerWidth(composition);
  for (const time of samples(ready, recover, segments)) {
    const point: IAutoMovieVector3 = requireSceneResult(face(time)).position;
    const radius: number = Math.hypot(point.x - floor.x, point.z - floor.z);
    assert(point.y > floor.y && point.y <= rim.y, `${label}: the spoon's face leaves the pan's depth at ${time} s`);
    assert(radius < width / 2, `${label}: the spoon's face reaches the pan's wall at ${time} s, ${radius} m out`);
  }

  const laid: IAutoMovieRigidTransform = spoon(putDown.end);
  for (const time of samples(putDown.end, performance.end, segments)) {
    const moved: number = AutoMovieGeometryVector3.distance(spoon(time).position, laid.position);
    assert(
      moved <= AutoMovieCoreFilmTolerance.SITE,
      `${label}: the laid spoon moves ${(moved * 1000).toFixed(3)} mm by ${time} s`,
    );
  }
}

/** The pan's inner width from its model's `inside` affordance. */
function innerWidth(composition: IPlaygroundComposition): number {
  const pan: IPlaygroundComposition.IObject | undefined = composition.objects?.find(
    ({ subject }: IPlaygroundComposition.IObject): boolean => subject === "pan",
  );
  assert(pan, "the kitchen has its pan");
  const model: SceneArchetype.Model = SceneArchetype.model(pan);
  const inside = model.affordances?.find(({ id }: { id: string }): boolean => id === "inside");
  assert(inside?.width !== undefined, "the pan has an inner width");
  return inside.width;
}

/** A 120 Hz grid over an interval with every action event in it added. */
function samples(from: number, to: number, segments: readonly IAutoMovieMotionHumanSegment[]): number[] {
  const times: Set<number> = new Set([from, to]);
  for (let i: number = 1; from + i / RATE < to; ++i) times.add(from + i / RATE);
  for (const segment of segments)
    for (const { time } of segment.motion.events) {
      const at: number = segment.offset + time;
      if (from <= at && at <= to) times.add(at);
    }
  return [...times].sort((a: number, b: number): number => a - b);
}
