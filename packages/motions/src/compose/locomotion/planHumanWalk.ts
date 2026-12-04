import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanStep,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import type { IHumanWalkPlan } from "./IHumanWalkPlan";
import type { IHumanWalkPrint } from "./IHumanWalkPrint";
import type { IHumanWalkStep } from "./IHumanWalkStep";
import type { IPlannedWalk } from "./IPlannedWalk";
import { STAND_TOE_OUT } from "../../internal/foot-support/STAND_TOE_OUT";
import { WALK_REACH_TWIST } from "./WALK_REACH_TWIST";
import { WalkPath } from "./WalkPath";
import { prepareHumanWalkGround } from "../../internal/walking-terrain/prepareHumanWalkGround";
import { prepareWalkHeadingClosing } from "../../internal/walk-footprints/prepareWalkHeadingClosing";

/*
 * A walk's footfalls along a floor path in whole steps, ending with the feet
 * side by side, in closed form.
 *
 * People of different leg length walk alike at equal Froude number
 * `Fr = v^2 / (g l)`, `l` the hip height (Alexander 1984). A step is
 * `1.2 l Fr^(1/4)` (Grieve and Gear 1966), at most the two legs' reach at the
 * hip's range; the count is rounded up and each step keeps the pace's period.
 * A foot swings 40 % of its stride, so a double support lasts a tenth of it
 * (Perry and Burnfield). The comfortable pace is Froude 0.25, the metabolic
 * minimum (PMID 21653821); a walk becomes a run past 0.5 (Alexander 1984).
 */
export function planHumanWalk(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IMeasureLocomote,
): IPlannedWalk | IAutoMovieMotionHumanMeasureFailure {
  const hip: number = context.body.measure.hipHeight;
  const weight: number = AutoMovieEngineGravity.STANDARD * hip;
  const speed: number =
    typeof props.speed === "number"
      ? props.speed
      : Math.sqrt(
          (props.speed === "slow"
            ? FROUDE.slow
            : props.speed === "fast"
              ? FROUDE.fast
              : FROUDE.normal) * weight,
        );
  const fastest: number = Math.sqrt(FASTEST * weight);
  if (!(speed > 0 && speed <= fastest))
    return {
      success: false,
      kind: "parameter",
      axis: "speed",
      value: speed,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: fastest,
        unit: "m/s",
        open: "minimum",
      },
      reason: `this body walks at up to ${fastest.toFixed(2)} m/s, and ${speed} m/s was asked`,
      fix: "walk slower, or use the run mode",
    };
  const full: number =
    (props.stride ?? 1) *
    hip *
    Math.min(LONGEST, 1.2 * Math.pow((speed * speed) / weight, 0.25));
  const floor: IAutoMovieVector3 = AutoMovieEngineVector3.horizontal(
    context.entry.posture.root,
  );
  const ground: ReturnType<typeof prepareHumanWalkGround> | undefined =
    props.ground === undefined
      ? undefined
      : prepareHumanWalkGround(context, props.ground);
  const terrain: IHumanWalkPlan["ground"] = ground === undefined
    ? undefined
    : { entry: ground.height(floor), height: ground.height };
  const path: WalkPath = new WalkPath([floor, ...(props.path ?? [floor])]);
  const count: number =
    path.length === 0
      ? 2 * (props.cycles ?? 1)
      : Math.max(1, Math.ceil(path.length / full));
  const period: number = full / speed;
  const stride: number = path.length / count;
  const center: IAutoMovieVector3 | undefined = turnCenter(
    context,
    props,
    path,
  );
  const way: (along: number) => number = prepareWay(
    context,
    props.facing,
    path,
    full,
  );
  const inPlace: boolean = path.length === 0 || center !== undefined;
  const facing: (along: number, footfall: number) => number = prepareFacing(
    way,
    props.face,
    path.length,
    count,
    inPlace,
  );
  const lead: AutoMovieHumanSide =
    props.lead ??
    prepareTrailing(context)((inPlace ? props.face : undefined) ?? way(0));
  const other: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const stance: IAutoMovieVector3 = ankleMiddle(
    context.body.rest[AutoMovieEngineBoneIndex.leftFoot]!,
    context.body.rest[AutoMovieEngineBoneIndex.rightFoot]!,
  );
  const leading: ReturnType<typeof prepareAnkleAt> = prepareAnkleAt(
    context,
    lead,
    stance,
  );
  const following: ReturnType<typeof prepareAnkleAt> = prepareAnkleAt(
    context,
    other,
    stance,
  );
  const steps: readonly IHumanWalkStep[] = Array.from(
    { length: count + 1 },
    (_unused: unknown, i: number): IHumanWalkStep => {
      const closes: boolean = i >= count - 1;
      const last: boolean = i === count;
      const along: number = closes ? path.length : (i + 1) * stride;
      const middle: number = last ? along : (i * stride + along) / 2;
      const heading: number = facing(middle, last ? i : i - 0.5);
      const yaw: number = facing(along, i);
      const leads: boolean = i % 2 === 0;
      const side: AutoMovieHumanSide = leads ? lead : other;
      const place: IAutoMovieVector3 = path.at(middle);
      // The first closing strike puts one foot on the new datum. Share its
      // correction with the foot that still bears at the preceding print.
      const support: IAutoMovieVector3 =
        center === undefined && path.length > 0 && i === count - 1
          ? AutoMovieEngineVector3.addScaled(
              place,
              AutoMovieEngineQuaternion.rotateVector(
                humanPostureHeading({ yaw, pitch: 0, roll: 0 }),
                stance,
              ),
              -0.5,
            )
          : place;
      const ankle: IAutoMovieVector3 = (leads ? leading : following)(
        center ?? path.at(along),
        yaw,
        center !== undefined || (path.length > 0 && closes),
      );
      return {
        side,
        ...(ground === undefined ? { ankle } : ground[side].place(ankle, yaw)),
        yaw,
        lifts: i * period,
        lands: (i + SWING) * period,
        middle: ground === undefined ? support : { ...support, y: ground.height(support) },
        heading,
      };
    },
  );
  return {
    success: true,
    plan: {
      period,
      stride,
      end: (count + SWING) * period,
      entered: [
        entered(context, lead, ground !== undefined),
        entered(context, other, ground !== undefined),
      ],
      ...(terrain === undefined ? {} : { ground: terrain }),
      steps,
    },
  };
}

/*
 * A travelling turn advances over the final swings as in `walkSteps`: split
 * it into equal shares within the hip twist that a step can carry after
 * toe-out. Both closing prints face the arrival. At heel strike the pelvis
 * takes the turn share midway between the two feet that are bearing.
 */
function prepareFacing(
  way: (along: number) => number,
  face: number | undefined,
  length: number,
  count: number,
  inPlace: boolean,
): (along: number, footfall: number) => number {
  if (face === undefined) return way;
  if (inPlace) return (): number => face;
  const approach: number = way(length);
  const turn: number = AutoMovieEngineMath.wrapDegrees(face - approach);
  const closing: number = prepareWalkHeadingClosing(
    WALK_REACH_TWIST - STAND_TOE_OUT,
  )(turn);
  const before: number = count - 1 - closing;
  return (along: number, footfall: number): number => {
    if (footfall >= count - 1) return face;
    const yaw: number = way(along);
    if (footfall <= before) return yaw;
    const from: number = AutoMovieEngineMath.wrapDegrees(yaw - approach);
    const share: number = (footfall - before) / closing;
    return approach + from + share * (turn - from);
  };
}

/*
 * A direct turn at the entered site keeps its feet centered where they stood.
 * The rig's root and the standing ankles can have different floor origins.
 * Either can identify the site, and the path still owns root place and timing.
 */
function turnCenter(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IMeasureLocomote,
  path: WalkPath,
): IAutoMovieVector3 | undefined {
  const { face, facing }: IAutoMovieMotionHumanStep.IMeasureLocomote = props;
  if (face === undefined || (facing !== undefined && facing !== "path"))
    return undefined;
  const { left, right }: IAutoMovieMotionHumanEntryState["feet"] =
    context.entry.feet;
  const center: IAutoMovieVector3 = ankleMiddle(left.ankle, right.ankle);
  if (path.length === 0) return center;
  if (props.path?.length !== 1) return undefined;
  const to: IAutoMovieVector3 = props.path[0]!;
  const site: number = AutoMovieEngineFilmTolerance.SITE;
  return path.length <= site ||
    Math.hypot(to.x - center.x, to.z - center.z) <= site
    ? center
    : undefined;
}

/* The midpoint of a pair of ankles projected onto the floor. */
function ankleMiddle(
  left: IAutoMovieVector3,
  right: IAutoMovieVector3,
): IAutoMovieVector3 {
  return { x: (left.x + right.x) / 2, y: 0, z: (left.z + right.z) / 2 };
}

/*
 * The body's heading at a distance along the path, before its arrival.
 */
function prepareWay(
  context: IAutoMovieMotionHumanActionContext,
  facing: IAutoMovieMotionHumanStep.IMeasureLocomote["facing"],
  path: WalkPath,
  step: number,
): (along: number) => number {
  if (typeof facing === "object" && facing.type === "yaw") {
    const { yaw } = facing;
    return (): number => yaw;
  }
  if (typeof facing === "object" && facing.type === "world") {
    const { position } = facing.transform;
    return (along: number): number => {
      const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        position,
        path.at(along),
      );
      return (Math.atan2(toward.x, toward.z) * 180) / Math.PI;
    };
  }
  if (path.length === 0) {
    const { yaw } = context.entry.posture;
    return (): number => yaw;
  }
  return path.prepareHeading(step / 2);
}

/*
 * A foot's ankle at a site facing `yaw`. A closing pair is laid across the
 * floor stop, using the rest ankle midpoint as its local origin.
 */
function prepareAnkleAt(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  restCenter: IAutoMovieVector3,
): (
  point: IAutoMovieVector3,
  yaw: number,
  centered: boolean,
) => IAutoMovieVector3 {
  const rest: IAutoMovieVector3 =
    context.body.rest[
      side === "left"
        ? AutoMovieEngineBoneIndex.leftFoot
        : AutoMovieEngineBoneIndex.rightFoot
    ]!;
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    rest,
    restCenter,
  );
  return (point, yaw, centered) =>
    AutoMovieEngineVector3.add(
      point,
      AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading({ yaw, pitch: 0, roll: 0 }),
        centered ? offset : rest,
      ),
    );
}

/*
 * The stance a foot enters in.
 */
function entered(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  ground: boolean,
): IHumanWalkPrint {
  const foot: IAutoMovieMotionHumanEntryState.IFoot =
    side === "left" ? context.entry.feet.left : context.entry.feet.right;
  return {
    side,
    ankle: foot.ankle,
    yaw: humanPostureHeadingAngles(foot.rotation).yaw,
    ...(ground ? { rotation: foot.rotation } : {}),
  };
}

/*
 * The foot that leads off: the one in the air, else the one farther back along
 * the way, the right when they stand level.
 */
function prepareTrailing(
  context: IAutoMovieMotionHumanActionContext,
): (yaw: number) => AutoMovieHumanSide {
  const feet: IAutoMovieMotionHumanEntryState["feet"] = context.entry.feet;
  if (!feet.left.planted) return (): AutoMovieHumanSide => "left";
  if (!feet.right.planted) return (): AutoMovieHumanSide => "right";
  const apart: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    feet.right.ankle,
    feet.left.ankle,
  );
  return (yaw: number): AutoMovieHumanSide => {
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading({ yaw, pitch: 0, roll: 0 }),
      { x: 0, y: 0, z: 1 },
    );
    return AutoMovieEngineVector3.dot(apart, forward) > 0 ? "left" : "right";
  };
}

/*
 * A swing's share of a step's period: 40 % of the stride's two (Perry and
 * Burnfield).
 */
const SWING: number = 0.8;

/*
 * Each pace's Froude number: the metabolic minimum of ordinary limbs (PMID
 * 21653821) and the slow and fast outdoor paces of healthy adults, 0.82 and
 * 1.72 m/s at the reference hip of 0.93 m (Murtagh et al. 2021, Sports Med
 * 51:125).
 */
const FROUDE: Readonly<Record<IAutoMovieMotionHumanGait.WalkPace, number>> = {
  slow: (0.82 * 0.82) / (AutoMovieEngineGravity.STANDARD * 0.93),
  normal: 0.25,
  fast: (1.72 * 1.72) / (AutoMovieEngineGravity.STANDARD * 0.93),
};

/*
 * The Froude number past which a walk becomes a run (Alexander 1984).
 */
const FASTEST: number = 0.5;

/*
 * The longest step, hip heights: the trailing thigh at the hip's 30 degrees of
 * extension less a 2 degree margin, the leading one at its 20 degrees of
 * flexion at contact (Perry and Burnfield).
 */
const LONGEST: number =
  Math.sin((28 * Math.PI) / 180) + Math.sin((20 * Math.PI) / 180);
