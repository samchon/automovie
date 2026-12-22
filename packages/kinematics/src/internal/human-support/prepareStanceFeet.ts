import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryUnitStepOperations as Ease,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IStanceFoot } from "../human-gait/IStanceFoot";
import { outlineSoles } from "../human-gait/outlineSoles";
import { turnAbout } from "../human-gait/turnAbout";
import type { IBearing } from "./IBearing";
import type { IStanceLive } from "./IStanceLive";
import type { IStanceMeasure } from "./IStanceMeasure";
import { footPoint } from "./footPoint";
import { raiseSole } from "./raiseSole";

type Posed = Pick<IStanceLive, "posture" | "bones">;
type Point = ReturnType<typeof footPoint>;

/** How a sole stands off its level frame. */
interface ITilt {
  point: Point;

  /** Degrees that the heel is up, below zero where the ball is. */
  tilt: number;

  /** Degrees that the toes bend up from the sole. */
  bend: number;
}

/**
 * Read how the soles of a supported body stand on their places.
 *
 * A foot that bears on its ball, its toes or its heel is as steep there as the
 * postures state it. A foot borne on entry counts from how it stood.
 *
 * @param props.kept The bearings that keep the entered place from the start.
 * @param props.bearings The bearings of the feet, ordered by their start.
 * @param props.levels The level frame of each sole where it lands, read when asked.
 * @param props.stated The bones that the postures move.
 */
export function prepareStanceFeet(props: {
  measure: IStanceMeasure;
  bearings: readonly IBearing[];
  kept: ReadonlySet<IBearing>;
  levels: ReadonlyMap<IBearing, IAutoMovieRigidTransform>;
  stated: ReadonlySet<AutoMovieHumanoidBone>;
  start: number;
  pose: (second: number, left: boolean) => Posed;
}): {
  level: (item: IBearing, posed: Pick<Posed, "posture">) => IAutoMovieRigidTransform;
  ankle: (item: IBearing, posed: Posed) => IAutoMovieRigidTransform;
  area: (item: IBearing, posed: Posed) => IAutoMovieVector3[];
  raise: (side: AutoMovieHumanSide, ankle: IAutoMovieRigidTransform, live: IStanceLive) => IAutoMovieRigidTransform;
} {
  const { measure, bearings, kept, levels, stated, start, pose } = props;

  function sideOf({ part }: IBearing): AutoMovieHumanSide {
    return part === "leftFoot" ? "left" : "right";
  }
  /** How steep the postures have the foot. */
  function stands(item: IBearing, { posture, bones }: Posed): ITilt {
    const point: Point = footPoint(item);
    const side: AutoMovieHumanSide = sideOf(item);
    if (point === "sole" || (!stated.has(`${side}Foot`) && !stated.has(`${side}Toes`))) return { point, tilt: 0, bend: 0 };
    const toes: number = Math.max(0, posture.joints.find(({ bone }): boolean => bone === `${side}Toes`)?.flexion ?? 0);
    if (point === "ball") return { point, tilt: toes, bend: toes };
    const sole: IAutoMovieRigidTransform = Rigid.prepareCompose(Rigid.bone(bones[Index[`${side}Foot`]]!))(measure.soles[side]);
    const ahead: IAutoMovieVector3 = Q.rotateVector(posture.rotation, Q.rotateVector(sole.rotation, { x: 0, y: 0, z: 1 }));
    const pitch: number = Math.asin(Math.max(-1, Math.min(1, -ahead.y))) / Q.DEG2RAD;
    if (point === "heel") return { point, tilt: Math.min(0, pitch), bend: 0 };
    const tilt: number = Math.max(0, pitch);
    return { point, tilt, bend: Math.min(tilt, toes) };
  }
  const opening: Posed = pose(start, false);
  const entered: ReadonlyMap<IBearing, ITilt> = new Map(bearings.filter((item: IBearing): boolean => kept.has(item))
    .map((item: IBearing): [IBearing, ITilt] => [item, stands(item, opening)]));
  const landed: ReadonlyMap<IBearing, number> = new Map(bearings.filter(({ pivot }: IBearing): boolean => pivot === true)
    .map((item: IBearing): [IBearing, number] => [item, pose(item.start, true).posture.heading]));
  function tiltOf(item: IBearing, posed: Posed): ITilt {
    const { point, tilt, bend }: ITilt = stands(item, posed);
    const before: ITilt | undefined = entered.get(item);
    return before ? { point, tilt: tilt - before.tilt, bend: bend - before.bend } : { point, tilt, bend };
  }
  function lean(side: AutoMovieHumanSide, level: IAutoMovieRigidTransform, { point, tilt, bend }: ITilt): IAutoMovieRigidTransform {
    const foot: IStanceFoot = measure.feet[side];
    return tilt === 0 || point === "sole" ? level : raiseSole({ foot, level, point, tilt, bend });
  }
  function levelOf(item: IBearing, { posture }: Pick<Posed, "posture">): IAutoMovieRigidTransform {
    const level: IAutoMovieRigidTransform = levels.get(item)!;
    if (!item.pivot) return level;
    const about: IAutoMovieVector3 = measure.feet[sideOf(item)][footPoint(item) === "heel" ? "heel" : "ball"];
    return turnAbout(level, about, posture.heading - landed.get(item)!, about);
  }

  function ankle(item: IBearing, posed: Posed): IAutoMovieRigidTransform {
    const side: AutoMovieHumanSide = sideOf(item);
    return Rigid.prepareCompose(lean(side, levelOf(item, posed), tiltOf(item, posed)))(measure.feet[side].ankle);
  }
  function area(item: IBearing, posed: Posed): IAutoMovieVector3[] {
    const { feet, body } = measure;
    const { heel, ball, toe, breadth }: IStanceFoot = feet[sideOf(item)];
    const level: IAutoMovieRigidTransform = levelOf(item, posed);
    const { point, tilt }: ITilt = tiltOf(item, posed);
    if (tilt === 0) return outlineSoles([level], body);
    const place: (point: IAutoMovieVector3) => IAutoMovieVector3 = Rigid.preparePoint(level);
    const across: IAutoMovieVector3 = { x: breadth / 2, y: 0, z: 0 };
    return (point === "heel" ? [heel] : point === "ball" ? [ball, toe] : [toe])
      .flatMap((at: IAutoMovieVector3): IAutoMovieVector3[] => [place(V.add(at, across)), place(V.subtract(at, across))]);
  }

  interface IRun {
    item: IBearing;
    first: ITilt;
    last: ITilt;
  }
  const runs: Record<AutoMovieHumanSide, IRun[]> = { left: [], right: [] };
  for (const item of bearings)
    runs[sideOf(item)].push({ item, first: tiltOf(item, pose(item.start, false)), last: tiltOf(item, pose(item.end, true)) });
  /** Tilt a foot of the reference, whose soles are level, as the postures have it. */
  function raise(side: AutoMovieHumanSide, frame: IAutoMovieRigidTransform, live: IStanceLive): IAutoMovieRigidTransform {
    const { second, left } = live;
    const own: readonly IRun[] = runs[side];
    let k: number = own.length - 1;
    while (k > 0 && (own[k]!.item.start > second || (left && own[k]!.item.start === second))) --k;
    const run: IRun | undefined = own[k];
    if (!run) return frame;
    const level: IAutoMovieRigidTransform = Rigid.prepareCompose(frame)(measure.soles[side]);
    const next: IRun | undefined = own[k + 1];
    function fade({ point, tilt, bend }: ITilt, share: number): ITilt {
      return { point, tilt: tilt * share, bend: bend * share };
    }
    let sole: IAutoMovieRigidTransform;
    if (second <= run.item.start) sole = lean(side, level, run.first);
    else if (second < run.item.end || (second === run.item.end && left)) sole = lean(side, level, tiltOf(run.item, live));
    else {
      const share: number = next ? Ease.smootherstep((second - run.item.end) / (next.item.start - run.item.end)) : 0;
      sole = lean(side, level, fade(run.last, 1 - share));
      if (next) sole = lean(side, sole, fade(next.first, share));
    }
    return Rigid.prepareCompose(sole)(measure.feet[side].ankle);
  }
  return { level: levelOf, ankle, area, raise };
}
