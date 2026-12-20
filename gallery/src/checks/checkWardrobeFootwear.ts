import { prepareGalleryModel } from "../archetypes/prepareGalleryModel";
import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieMotionHumanSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { strict as assert } from "node:assert";

import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "../scenes/package/SceneArchetype";
import type { checkSceneTakes } from "./checkSceneTakes";

/** Samples a second for the counterexample search. */
const RATE: number = 120;

/**
 * Check the shoe after it is put on: worn through the rise and the stand, it
 * rides the foot and bears on the floor without passing into it.
 *
 * Scenarios, on every published take:
 *
 * 1. The actor threads the shoe on, rises, stands, sits and threads it off,
 *    in that order, as authored.
 * 2. From the end of `footwearOn` to the start of `footwearOff` the shoe's
 *    frame keeps its place in the dressed foot's frame within the distance a
 *    contact site may lie from where it is held.
 * 3. Over the same interval no shoe shape reaches below the floor by more than
 *    a rigid contact's depth.
 *
 * Each is read at every 120 Hz sample; the samples search for counterexamples
 * and prove nothing between them.
 */
export namespace checkWardrobeFootwear {
  /** The played takes it reads: every published take. */
  export const READERS: readonly checkSceneTakes.IReader[] = [
    { scene: "wardrobe-change", takes: [0, 1, 2, 3], read },
  ];

  /** What the worn shoe does between being put on and taken off. */
  export interface IWorn {
    /** Film seconds it is worn. */
    from: number;
    to: number;

    /** The largest shift of the shoe in the foot's frame, metres. */
    shift: number;

    /** When it shifts most. */
    shiftedAt: number;

    /** The lowest shoe point, metres above the floor. */
    lowest: number;

    /** When it is lowest. */
    lowestAt: number;
  }

  /**
   * Measure the worn shoe on one played take.
   *
   * @param played The take.
   * @returns The worn interval's shift and lowest point.
   */
  export function measure(played: checkSceneTakes.IPlayed): IWorn {
    const { performance } = played;
    const segments: readonly IAutoMovieMotionHumanSegment[] = performance.segments("actor");
    const on: IAutoMovieMotionHumanSegment | undefined = thread(segments, "footwearOn");
    const off: IAutoMovieMotionHumanSegment | undefined = thread(segments, "footwearOff");
    assert(on && off, "the actor puts the shoe on and takes it off");
    const between: string[] = segments
      .filter(({ offset }) => offset >= on.end && offset < off.offset)
      .map(({ name }) => name);
    assert.deepEqual(between, ["rise", "stand", "everydaySit"], "the shoe is worn through the rise, stand and sit");

    const side: "left" | "right" = (on.params as { side: "left" | "right" }).side;
    const foot: number = AutoMovieGeometryBoneIndex[side === "left" ? "leftFoot" : "rightFoot"];
    const bones: (t: number) => IAutoMovieResolvedBones = performance.bones("actor");
    const shoe: (t: number) => IAutoMovieRigidTransform = performance.prop("shoe");
    const lowest: ((pose: IAutoMovieRigidTransform) => number)[] = shapes(played.composition).map(
      (shape: IAutoMoviePhysicalShape) => AutoMovieGeometryPhysics.preparePhysicalShapeBoundsLowest(shape),
    );
    const local = (time: number): IAutoMovieVector3 => {
      const bone = bones(time)[foot]!;
      return AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(bone.worldRotation),
        AutoMovieGeometryVector3.subtract(shoe(time).position, bone.worldPosition),
      );
    };
    const fitted: IAutoMovieVector3 = local(on.end);
    const worn: IWorn = {
      from: on.end,
      to: off.offset,
      shift: 0,
      shiftedAt: on.end,
      lowest: Infinity,
      lowestAt: on.end,
    };
    const times: number[] = [off.offset];
    for (let i: number = 0; on.end + i / RATE < off.offset; ++i) times.push(on.end + i / RATE);
    for (const time of times) {
      const shift: number = AutoMovieGeometryVector3.distance(local(time), fitted);
      if (shift > worn.shift) {
        worn.shift = shift;
        worn.shiftedAt = time;
      }
      const pose: IAutoMovieRigidTransform = shoe(time);
      const height: number = Math.min(...lowest.map((read) => read(pose)));
      if (height < worn.lowest) {
        worn.lowest = height;
        worn.lowestAt = time;
      }
    }
    return worn;
  }
}

function read(played: checkSceneTakes.IPlayed): void {
  const label: string = played.take.label;
  const worn: checkWardrobeFootwear.IWorn = checkWardrobeFootwear.measure(played);
  assert(
    worn.shift <= AutoMovieCoreFilmTolerance.SITE,
    `${label}: the worn shoe shifts ${(worn.shift * 1000).toFixed(3)} mm on the foot at ${worn.shiftedAt} s`,
  );
  assert(
    worn.lowest >= -AutoMovieCoreFilmTolerance.RIGID,
    `${label}: the worn shoe sinks ${(-worn.lowest * 1000).toFixed(3)} mm into the floor at ${worn.lowestAt} s`,
  );
}

function thread(
  segments: readonly IAutoMovieMotionHumanSegment[],
  kind: "footwearOn" | "footwearOff",
): IAutoMovieMotionHumanSegment | undefined {
  return segments.find(
    ({ name, params }) => name === "thread" && (params as { kind?: string }).kind === kind,
  );
}

function shapes(composition: IPlaygroundComposition): readonly IAutoMoviePhysicalShape[] {
  const object: IPlaygroundComposition.IObject | undefined = composition.objects?.find(
    ({ subject }: IPlaygroundComposition.IObject): boolean => subject === "shoe",
  );
  assert(object, "the wardrobe has its shoe");
  const model: SceneArchetype.Model = SceneArchetype.model(object);
  assert(SceneArchetype.physical(model), "the shoe has physical shapes");
  return prepareGalleryModel.solids(model);
}
