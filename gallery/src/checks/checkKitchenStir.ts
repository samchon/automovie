import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "../scenes/package/SceneArchetype";
import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";
import { requireSceneResult } from "./requireSceneResult";

/** The arm planner's material contact bound, metres. */
const HOLD: number = 0.001;

/** Samples a second for the counterexample search. */
const RATE: number = 120;

/**
 * Check the cook's whole kitchen chain on every take: the spoon taken up,
 * stirred inside the pan, laid in the tray and left there.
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
  const actions: readonly IAutoMoviePerformanceReader.IAction[] = readPerformance.actions(performance, "cook", false);
  assert.deepEqual(actions.map(({ program }) => program), checkKitchenStir.CHAIN, `${label}: the cook's chain`);
  const [pickUp, stir, putDown] = actions as [
    IAutoMoviePerformanceReader.IAction,
    IAutoMoviePerformanceReader.IAction,
    IAutoMoviePerformanceReader.IAction,
  ];
  assert(pickUp.interval.end <= stir.entry, `${label}: the spoon is taken before the stir`);
  const ready: number = readPerformance.eventTime(stir, "ready");
  const recover: number = readPerformance.eventTime(stir, "recover");
  assert(ready < recover, `${label}: the stir works between ready and recover`);

  const bones: (t: number) => IAutoMovieResolvedBones = readPerformance.bones(performance, "cook");
  const grip = readPerformance.site(performance, "spoon", "grip");
  const face = readPerformance.site(performance, "spoon", "face");
  const spoon: (t: number) => IAutoMovieRigidTransform = readPerformance.prop(performance, "spoon");

  // The holding hand is the one whose grip carries the spoon as the pickup ends.
  const held: readonly IAutoMoviePerformanceReader.IContact[] = performance.contacts.filter(
    ({ performer, kind, support, start, end }: IAutoMoviePerformanceReader.IContact): boolean =>
      performer === "cook" && kind === "grip" && support.kind === "prop" && support.subject === "spoon" &&
      support.carries !== false && start <= pickUp.interval.end && pickUp.interval.end <= end,
  );
  const [hand] = new Set(held.map(({ part }: IAutoMoviePerformanceReader.IContact) => part));
  assert(hand === "leftHand" || hand === "rightHand", `${label}: no hand of the cook carries the spoon after the pickup`);
  const carrier: number = AutoMovieGeometryBoneIndex[hand];
  function local(time: number): IAutoMovieVector3 {
    const bone = bones(time)[carrier]!;
    return AutoMovieGeometryQuaternion.rotateVector(
      AutoMovieGeometryQuaternion.inverse(bone.worldRotation),
      AutoMovieGeometryVector3.subtract(requireSceneResult(grip(time)).position, bone.worldPosition),
    );
  }

  const socket: IAutoMovieVector3 = local(pickUp.interval.end);
  for (const time of samples(pickUp.interval.end, putDown.interval.start, actions)) {
    const drift: number = AutoMovieGeometryVector3.distance(local(time), socket);
    assert(
      drift <= HOLD,
      `${label}: the spoon's grip slips ${(drift * 1000).toFixed(3)} mm in the ${hand} at ${time} s`,
    );
  }

  const floor: IAutoMovieVector3 = requireSceneResult(readPerformance.site(performance, "pan", "inside")(stir.entry)).position;
  const rim: IAutoMovieVector3 = requireSceneResult(readPerformance.site(performance, "pan", "rim")(stir.entry)).position;
  const width: number = innerWidth(composition);
  for (const time of samples(ready, recover, actions)) {
    const point: IAutoMovieVector3 = requireSceneResult(face(time)).position;
    const radius: number = Math.hypot(point.x - floor.x, point.z - floor.z);
    assert(point.y > floor.y && point.y <= rim.y, `${label}: the spoon's face leaves the pan's depth at ${time} s`);
    assert(radius < width / 2, `${label}: the spoon's face reaches the pan's wall at ${time} s, ${radius} m out`);
  }

  const laid: IAutoMovieRigidTransform = spoon(putDown.interval.end);
  for (const time of samples(putDown.interval.end, performance.interval.end, actions)) {
    const moved: number = AutoMovieGeometryVector3.distance(spoon(time).position, laid.position);
    assert(
      moved <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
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
function samples(from: number, to: number, actions: readonly IAutoMoviePerformanceReader.IAction[]): number[] {
  const times: Set<number> = new Set([from, to]);
  for (let i: number = 1; from + i / RATE < to; ++i) times.add(from + i / RATE);
  for (const action of actions)
    for (const { filmSecond } of action.events) {
      if (from <= filmSecond && filmSecond <= to) times.add(filmSecond);
    }
  return [...times].sort((a: number, b: number): number => a - b);
}
