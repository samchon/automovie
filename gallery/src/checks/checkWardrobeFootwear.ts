import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { prepareGalleryModel } from "../archetypes/prepareGalleryModel";
import { playgroundActionIds } from "../playground/package/playgroundActionIds";
import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "../scenes/package/SceneArchetype";
import { readPerformance } from "../takes/package/readPerformance";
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
    const { composition, performance } = played;
    const segments = readPerformance.actions(performance, "actor", false);
    const authored = playgroundActionIds(composition.performers).get("actor")!;
    const on = thread(segments, authored, "footwearOn");
    const off = thread(segments, authored, "footwearOff");
    assert(on && off, "the actor puts the shoe on and takes it off");
    const between: string[] = segments
      .filter(({ interval }) => interval.start >= on.action.interval.end && interval.start < off.action.interval.start)
      .map(({ program }) => program);
    assert.deepEqual(between, ["rise", "stand", "everydaySit"], "the shoe is worn through the rise, stand and sit");

    const side: "left" | "right" = (on.authored.params as { side: "left" | "right" }).side;
    const foot: number = AutoMovieGeometryBoneIndex[side === "left" ? "leftFoot" : "rightFoot"];
    const bones: (t: number) => IAutoMovieResolvedBones = readPerformance.bones(performance, "actor");
    const shoe: (t: number) => IAutoMovieRigidTransform = readPerformance.prop(performance, "shoe");
    const lowest: ((pose: IAutoMovieRigidTransform) => number)[] = shapes(composition).map(
      (shape: IAutoMoviePhysicalShape) => AutoMovieGeometryPhysics.preparePhysicalShapeBoundsLowest(shape),
    );
    const local = (time: number): IAutoMovieVector3 => {
      const bone = bones(time)[foot]!;
      return AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(bone.worldRotation),
        AutoMovieGeometryVector3.subtract(shoe(time).position, bone.worldPosition),
      );
    };
    const from = on.action.interval.end;
    const to = off.action.interval.start;
    const fitted: IAutoMovieVector3 = local(from);
    const worn: IWorn = {
      from,
      to,
      shift: 0,
      shiftedAt: from,
      lowest: Infinity,
      lowestAt: from,
    };
    const times: number[] = [to];
    for (let i: number = 0; from + i / RATE < to; ++i) times.push(from + i / RATE);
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
    worn.shift <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
    `${label}: the worn shoe shifts ${(worn.shift * 1000).toFixed(3)} mm on the foot at ${worn.shiftedAt} s`,
  );
  assert(
    worn.lowest >= -AutoMovieGeometryFilmToleranceOperations.FILM_RIGID,
    `${label}: the worn shoe sinks ${(-worn.lowest * 1000).toFixed(3)} mm into the floor at ${worn.lowestAt} s`,
  );
}

function thread(
  segments: readonly IAutoMoviePerformanceReader.IAction[],
  authored: ReadonlyArray<{ id: string; action: IPlaygroundComposition.IAction }>,
  kind: "footwearOn" | "footwearOff",
): { action: IAutoMoviePerformanceReader.IAction; authored: IPlaygroundComposition.IAction } | undefined {
  const seen = new Map<string, number>();
  for (const action of segments) {
    const key = `${action.program}/${action.action}`;
    const occ = seen.get(key) ?? 0;
    seen.set(key, occ + 1);
    if (action.program !== "thread") continue;
    const match = authored.filter(
      ({ id, action: candidate }) => candidate.name === action.program && id === action.action,
    )[occ]?.action;
    if (match !== undefined && (match.params as { kind?: string }).kind === kind)
      return { action, authored: match };
  }
  return undefined;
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
