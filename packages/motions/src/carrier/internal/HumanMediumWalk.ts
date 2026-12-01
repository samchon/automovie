import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanMedium,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanWater } from "../../perform/internal/HumanWater";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { HumanMediumWalkData } from "./HumanMediumWalkData";
import { prepareShankTilt } from "./shankTilt";
import { prepareUnloadedFoot } from "./unloadedFoot";
import { planWalk } from "../../compose/locomotion/walk";

/*
 * Walk through a medium or into a wind: the walk (`walk`) at the speed the
 * medium allows, with the feet, arms and trunk adapted to it.
 *
 * In water the walk slows as the immersed body's quadratic drag
 * (`HumanWater.sum`) rises with depth, calibrated so that water 1.2 m deep
 * gives the measured 40 % slower walk, and the arms rise above the surface at
 * hip depth or deeper. Water deeper than the chest is refused: the body swims
 * there. In snow, sand or mud, a layer as deep as the medium's depth over the
 * firm ground, each stance sole sinks through the layer to the ground and each
 * swing lifts clear of its surface; the speed follows the terrain factor of the
 * walking-energy equation at equal metabolic power, `1/sqrt(eta)`, and a foot
 * stuck in mud halts the walk for the authored delay at each toe-off while it
 * is pulled free. A steady wind leans the body into it until gravity's moment
 * about the ankles balances the wind's, `tan(lean) = F / (m g)`; a wind beyond
 * what the feet's half length can bear is refused, for a gust the existing
 * perturbation's capture step answers. With neither medium nor wind this is the
 * walk unchanged.
 * Parameter context: The standing entry, the path, the medium and the wind.
 * Returns: The adapted walk.
 * For water above the chest, a sinking deeper than the
 * shank, or a wind beyond static balance.
 */
export function HumanMediumWalk(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanMedium.IWalkParams>,
): IAutoMovieMotionHumanActionPlan {
  const { to, via, medium, wind }: IAutoMovieMotionHumanMedium.IWalkParams =
    context.params;
  const body: IAutoMovieMotionHumanBody = context.body;
  function plan(pace: number): IAutoMovieMotionHumanActionPlan {
    return planWalk({
      ...context,
      params: {
        to,
        ...(via === undefined ? {} : { via }),
        ...(pace < 1 ? { manner: { pace } } : {}),
      },
    });
  }
  if (medium === undefined && wind === undefined) return plan(1);

  const ground: number =
    (context.entry.feet.left.ankle.y + context.entry.feet.right.ankle.y) / 2 -
    body.measure.ankleHeight;
  const depth: number = medium?.depth ?? 0;
  let pace: number = 1;
  let sink: number = 0;
  if (medium !== undefined) HumanMediumWalk.admitDepth(medium, body.measure);
  if (medium?.kind === "water") {
    pace = wading(body, context.entry.pose, ground, depth);
  } else if (medium !== undefined) {
    sink = depth;
    const eta: number =
      medium.kind === "snow"
        ? 1 + HumanMediumWalkData.SNOW_PER_METRE * depth
        : HumanMediumWalkData.TERRAIN[medium.kind];
    pace = 1 / Math.sqrt(eta);
  }
  const hold: number = medium?.kind === "mud" ? (medium.hold ?? 0) : 0;
  AutoMovieMotionHumanRefusal.Bound.within("medium.hold", hold, 0, 2, "s");

  // The wind's lean: gravity's moment about the ankles balances the wind's.
  const weight: number = body.profile.mass * AutoMovieEngineGravity.STANDARD;
  const push: IAutoMovieVector3 =
    wind === undefined ? { x: 0, y: 0, z: 0 } : { ...wind, y: 0 };
  const force: number = AutoMovieEngineVector3.length(push);
  const limit: number =
    (weight * body.measure.footLength) / 2 / body.measure.hipHeight;
  if (force > limit)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "wind",
      value: force,
      feasible: { kind: "range", minimum: 0, maximum: limit, unit: "N" },
      reason:
        "a steady wind this strong moves the pressure centre past the toes",
      fix: "stage it as a gust answered by a perturbation's capture step",
    });
  const lean: number = Math.atan(force / weight);
  const into: IAutoMovieVector3 =
    force === 0
      ? { x: 0, y: 0, z: 0 }
      : AutoMovieEngineVector3.scale(push, -1 / force);

  const walked: IAutoMovieMotionHumanActionPlan = plan(pace);
  const leftPlants: IAutoMovieMotionHumanContactWindow[] = [];
  const rightPlants: IAutoMovieMotionHumanContactWindow[] = [];
  for (const window of walked.contacts)
    if (window.kind === "plant" && window.part === "leftFoot")
      leftPlants.push(window);
    else if (window.kind === "plant" && window.part === "rightFoot")
      rightPlants.push(window);
  const surface: number = ground + depth;

  // A foot stuck in mud halts the walk for the hold at each toe-off while it
  // is pulled free: the walk's own clock pauses there, so both feet stay
  // where they are and the body waits.
  const offs: number[] = (hold === 0 ? [] : [...leftPlants, ...rightPlants])
    .map(
      (window: IAutoMovieMotionHumanContactWindow): number =>
        window.to * walked.duration,
    )
    .filter((off: number): boolean => off < walked.duration - 1e-9)
    .sort((a: number, b: number): number => a - b);
  const duration: number = walked.duration + offs.length * hold;
  const { walk: walkTime, film: filmTime } = prepareHeldClock(offs, hold);
  // The wind's lean as the trunk's pitch and roll take it, degrees.
  const windward: number = lean / AutoMovieEngineQuaternion.DEG2RAD;
  const hipsRest: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  // What a lifted foot rises by at the top of its swing.
  const lift: number = sink + HumanMediumWalkData.CLEARANCE;
  const unloaded: (
    hip: IAutoMovieVector3,
    goal: IAutoMovieHumanLimbGoal,
    weight?: number,
  ) => IAutoMovieHumanLimbGoal = prepareUnloadedFoot(body);
  const tiltOf: (
    hip: IAutoMovieVector3,
    ankle: IAutoMovieVector3,
    facing: IAutoMovieVector3,
  ) => number = prepareShankTilt(body);
  // The hands held above the surface, clear of the chest by an upper arm, when
  // the water is hip deep.
  const armsUp: boolean =
    medium?.kind === "water" && surface >= ground + body.measure.hipHeight;
  const above: number = surface + HumanMediumWalkData.ARMS_ABOVE;
  const forward: number = body.measure.chestDepth / 2 + body.measure.upperArm;
  const wade: number = Math.tan(
    HumanMediumWalkData.WADE_LEAN * AutoMovieEngineQuaternion.DEG2RAD,
  );
  function prepareSide(
    leg: `${AutoMovieHumanSide}Leg`,
    arm: `${AutoMovieHumanSide}Arm`,
    upperArm: `${AutoMovieHumanSide}UpperArm`,
    sign: 1 | -1,
    plants: readonly IAutoMovieMotionHumanContactWindow[],
  ): ISide {
    return {
      leg,
      arm,
      upperArm,
      sign,
      hipOffset: sign * body.measure.hipHalfWidth,
      out: sign * body.measure.shoulderHalfWidth,
      planted: AutoMovieEngineKeyframeSearch.prepareFirstContaining(
        plants.map(
          (
            window: IAutoMovieMotionHumanContactWindow,
          ): AutoMovieEngineKeyframeSearch.IInterval => ({
            start: window.from,
            end: window.to,
          }),
        ),
      ),
      edge: prepareNearestEdge(plants),
      swing: sink === 0 ? undefined : prepareSwingShare(plants),
    };
  }
  const sides: ISide[] = [
    prepareSide("leftLeg", "leftArm", "leftUpperArm", 1, leftPlants),
    prepareSide("rightLeg", "rightArm", "rightUpperArm", -1, rightPlants),
  ];
  return {
    ...walked,
    duration,
    events: walked.events.map(
      (event: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
        ...event,
        share: filmTime(event.share * walked.duration, false) / duration,
      }),
    ),
    contacts: walked.contacts.map(
      (
        window: IAutoMovieMotionHumanContactWindow,
      ): IAutoMovieMotionHumanContactWindow => ({
        ...window,
        from: filmTime(window.from * walked.duration, false) / duration,
        to: filmTime(window.to * walked.duration, true) / duration,
      }),
    ),
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const walkT: number = walkTime(t);
      const posture: IAutoMovieMotionHumanPosture = walked.posture(walkT);
      const ratio: number = walkT / walked.duration;
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
      const facing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.fromAxisAngle(
          HumanMediumWalkData.UP,
          posture.yaw,
        ),
        { x: 0, y: 0, z: 1 },
      );
      const left: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
        HumanMediumWalkData.UP,
        facing,
      );
      const pelvis: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        posture.root,
        // As the wind leans the body.
        AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading({
            ...posture,
            pitch:
              posture.pitch +
              windward * AutoMovieEngineVector3.dot(into, facing),
            roll:
              posture.roll -
              windward * AutoMovieEngineVector3.dot(into, left),
          }),
          hipsRest,
        ),
      );
      for (const side of sides) {
        const goal: IAutoMovieHumanLimbGoal | undefined = limbs[side.leg];
        if (goal === undefined) continue;
        const swing: number = side.swing === undefined ? 0 : side.swing(ratio);
        const rise: number = lift * Math.sin(Math.PI * swing);
        const point: IAutoMovieVector3 = {
          ...goal.point,
          y: goal.point.y + rise,
        };
        // The lifted foot turns with its shank, so the ankle keeps its angle.
        const hip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          pelvis,
          AutoMovieEngineVector3.scale(left, side.hipOffset),
        );
        const tilt: number =
          tiltOf(hip, point, facing) - tiltOf(hip, goal.point, facing);
        const lifted: IAutoMovieHumanLimbGoal = {
          ...goal,
          point,
          bend: { ...goal.bend, y: goal.bend.y + rise },
          ...(goal.rotation === undefined
            ? {}
            : {
                rotation: AutoMovieEngineQuaternion.multiply(
                  AutoMovieEngineQuaternion.fromAxisAngle(left, tilt),
                  goal.rotation,
                ),
              }),
        };
        // A foot no plant holds bears nothing: its ankle stays within
        // what a weightless ankle reaches.
        const bearing: boolean = side.planted(ratio) !== undefined;
        // Eased over `EASE` seconds from each plant's edge, so the foot
        // turns into and out of its plants without a jump.
        const edge: number = side.edge(ratio);
        limbs[side.leg] = bearing
          ? lifted
          : unloaded(
              hip,
              lifted,
              Math.min(1, (edge * walked.duration) / HumanMediumWalkData.EASE),
            );
      }
      if (armsUp)
        for (const side of sides) {
          // Held forward of the chest the trunk's wading lean carries
          // forward at the hands' height, clear of it by an upper arm.
          const waist: number = posture.root.y + hipsRest.y;
          const ahead: number = forward + Math.max(0, above - waist) * wade;
          const hand: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.add(
              posture.root,
              AutoMovieEngineVector3.scale(facing, ahead),
            ),
            AutoMovieEngineVector3.scale(left, 1.5 * side.out),
          );
          limbs[side.arm] = {
            point: { ...hand, y: above },
            bend: {
              ...AutoMovieEngineVector3.add(
                hand,
                AutoMovieEngineVector3.scale(left, side.out),
              ),
              y: above,
            },
          };
        }
      // Wading bends the trunk forward over the hips; the wind leans the
      // whole body about its feet, which the root's turn about the
      // skeleton's origin on the ground gives.
      const spine: readonly [number, number, number] = posture.joints.spine ?? [
        0, 0, 0,
      ];
      const joints: IAutoMovieMotionHumanPosture["joints"] = {
        ...posture.joints,
      };
      if (medium?.kind === "water")
        joints.spine = [
          spine[0] + HumanMediumWalkData.WADE_LEAN,
          spine[1],
          spine[2],
        ];
      // The arm on the windward side, which the lean brings in over its
      // thigh, abducts by the lean, so it hangs plumb clear of the leg.
      if (force > 0)
        for (const side of sides) {
          const arm: readonly [number, number, number] | undefined =
            joints[side.upperArm];
          if (arm === undefined) continue;
          const outward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
            left,
            side.sign,
          );
          joints[side.upperArm] = [
            arm[0],
            arm[1] +
              windward * Math.max(0, AutoMovieEngineVector3.dot(outward, into)),
            arm[2],
          ];
        }
      return {
        ...posture,
        joints,
        pitch:
          posture.pitch + windward * AutoMovieEngineVector3.dot(into, facing),
        roll: posture.roll - windward * AutoMovieEngineVector3.dot(into, left),
        limbs,
      };
    },
  };
}
/*
 * Depth admission for a medium that the walk can still cross on foot.
 */
export namespace HumanMediumWalk {
  /*
   * The two anatomical depths that limit the admitted media.
   */
  export type IMeasure = Pick<
    IAutoMovieMotionHumanBody["measure"],
    "chestHeight" | "shank"
  >;

  /*
   * Water is positive up to the chest. A solid layer extends up to the shank.
   */
  export function admitDepth(
    medium: NonNullable<IAutoMovieMotionHumanMedium.IWalkParams["medium"]>,
    measure: IMeasure,
  ): void {
    const { depth } = medium;
    if (medium.kind !== "water") {
      AutoMovieMotionHumanRefusal.Bound.within(
        "medium.depth",
        depth,
        0,
        measure.shank,
        "m",
      );
      return;
    }
    if (depth <= 0 || depth > measure.chestHeight)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "medium.depth",
        value: depth,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: measure.chestHeight,
          unit: "m",
        },
        reason: "water deeper than the chest is swum, not waded",
        fix: "swim (HumanWater) or wade shallower water",
      });
  }
}

/*
 * The walking speed share in water of a depth: quadratic drag calibrated on the
 * 1.2 m measurement.
 */
function wading(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  ground: number,
  depth: number,
): number {
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(pose);
  const unit: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  function drag(level: number): number {
    return AutoMovieEngineVector3.length(
      HumanWater.sum(body, bones, unit, { surface: ground + level }).drag,
    );
  }
  const here: number = drag(depth);
  if (here === 0) return 1;
  return Math.min(
    1,
    HumanMediumWalkData.WADE_SHARE *
      Math.sqrt(drag(HumanMediumWalkData.WADE_DEPTH) / here),
  );
}

/*
 * How far through its swing a foot is at a ratio of the walk: 0 while it is
 * planted, rising to 1 at the next plant.
 * Parameter windows: The foot's plants, in order.
 */
function prepareSwingShare(
  windows: readonly IAutoMovieMotionHumanContactWindow[],
): (ratio: number) => number {
  const swings: ISwing[] = [];
  for (let k: number = 0; k + 1 < windows.length; ++k) {
    const start: number = windows[k]!.to;
    const end: number = windows[k + 1]!.from;
    swings.push({ start, end, length: end - start });
  }
  const swinging: (ratio: number) => ISwing | undefined =
    AutoMovieEngineKeyframeSearch.prepareFirstContaining(swings);
  return (ratio: number): number => {
    const swing: ISwing | undefined = swinging(ratio);
    return swing === undefined ? 0 : (ratio - swing.start) / swing.length;
  };
}

/*
 * How far a ratio of the walk is from the nearest edge of a foot's plants.
 * Parameter windows: The foot's plants.
 * Returns: Infinity for a foot with none.
 */
function prepareNearestEdge(
  windows: readonly IAutoMovieMotionHumanContactWindow[],
): (ratio: number) => number {
  const edges: number[] = windows
    .flatMap((window: IAutoMovieMotionHumanContactWindow): number[] => [
      window.from,
      window.to,
    ])
    .sort((a: number, b: number): number => a - b);
  const after: (ratio: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      edges.length,
      (index: number): number => edges[index]!,
    );
  return (ratio: number): number => {
    const k: number = after(ratio);
    return Math.min(
      k > 0 ? Math.abs(ratio - edges[k - 1]!) : Infinity,
      k < edges.length ? Math.abs(ratio - edges[k]!) : Infinity,
    );
  };
}

/*
 * The walk's clock held for `hold` seconds at each toe-off.
 * Parameter offs: The walk's toe-offs, ascending, walk seconds.
 * Parameter hold: Seconds the walk waits at each of them.
 * Returns: `walk`, the walk's own second at a film second, the film second
 * inside a pause giving its toe-off; `film`, the film second of a walk second,
 * every pause before it added, and a pause that begins at it too when the walk
 * is leaving.
 */
function prepareHeldClock(
  offs: readonly number[],
  hold: number,
): {
  walk: (t: number) => number;
  film: (t: number, leaving: boolean) => number;
} {
  // Each pause with the film seconds it begins and ends at and the pause taken
  // before it, the holds added one by one.
  const pauses: IPause[] = [];
  let paused: number = 0;
  for (const off of offs) {
    pauses.push({
      off,
      start: off + paused,
      end: off + paused + hold,
      before: paused,
    });
    paused += hold;
  }
  const total: number = paused;
  const reached: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      pauses.length,
      (index: number): number => pauses[index]!.end,
    );
  const passed: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      pauses.length,
      (index: number): number => pauses[index]!.off,
    );
  const leaving: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      pauses.length,
      (index: number): number => pauses[index]!.off,
    );
  return {
    walk: (t: number): number => {
      const pause: IPause | undefined = pauses[reached(t)];
      if (pause === undefined) return t - total;
      return pause.start <= t ? pause.off : t - pause.before;
    },
    film: (t: number, leave: boolean): number => {
      const count: number = (leave ? leaving : passed)(t);
      return count === 0 ? t : t + (pauses[count - 1]!.before + hold);
    },
  };
}

/*
 * One side of the walk: the keys of its limb and joints, its sign on the body's
 * lateral axis and the offsets of its hip and shoulder from the pelvis, the
 * plants of its foot and, in a medium, how far through its swing the foot is.
 */
interface ISide {
  leg: `${AutoMovieHumanSide}Leg`;
  arm: `${AutoMovieHumanSide}Arm`;
  upperArm: `${AutoMovieHumanSide}UpperArm`;
  sign: 1 | -1;
  hipOffset: number;
  out: number;
  planted: (
    ratio: number,
  ) => AutoMovieEngineKeyframeSearch.IInterval | undefined;
  edge: (ratio: number) => number;
  swing: ((ratio: number) => number) | undefined;
}

/*
 * A foot's swing between two plants, in ratios of the walk.
 */
interface ISwing {
  start: number;
  end: number;
  length: number;
}

/*
 * One pause of the walk's clock: the toe-off it holds, the film seconds it
 * begins and ends at, and the pause taken before it.
 */
interface IPause {
  off: number;
  start: number;
  end: number;
  before: number;
}
