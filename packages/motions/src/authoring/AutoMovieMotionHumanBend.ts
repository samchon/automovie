import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResolvedJointAngles,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBendChain } from "../compose/internal/IHumanBendChain";
import type { IHumanBendSearchCandidate } from "../compose/internal/IHumanBendSearchCandidate";
import type { IHumanBendSearchScore } from "../compose/internal/IHumanBendSearchScore";
import { humanBendSearchStrained } from "../compose/internal/humanBendSearchStrained";
import { prepareHumanBendChain } from "../compose/internal/prepareHumanBendChain";
import { prepareHumanBendSearchStrainOf } from "../compose/internal/prepareHumanBendSearchStrainOf";
import { prepareHumanBendSide } from "../internal/bend-strain/prepareHumanBendSide";
import { prepareHumanBendSweep } from "../compose/internal/prepareHumanBendSweep";
import { prepareHumanBendTrunk } from "../compose/internal/prepareHumanBendTrunk";
import { prepareResolveHumanTrunk } from "../compose/internal/prepareResolveHumanTrunk";
import { prepareSearchHumanBendSearch } from "../compose/internal/prepareSearchHumanBendSearch";
import { STAND_ELBOW } from "../compose/locomotion/STAND_ELBOW";
import { prepareStandPosture } from "../compose/locomotion/prepareStandPosture";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../posture/internal/HumanHand";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import {
  prepareAlignHumanHandSurface,
} from "../posture/internal/prepareAlignHumanHandSurface";
import { prepareHumanColliderPlacement } from "../posture/internal/prepareHumanColliderPlacement";
import { prepareHumanFramePoint } from "../posture/internal/prepareHumanFramePoint";
import {
  preparePlaceHumanHandSurface,
} from "../posture/internal/preparePlaceHumanHandSurface";
import { preparePoseBones } from "../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../posture/internal/prepareResolveHumanPosture";

/**
 * Bend hints: the world point an elbow or a knee bends toward, from a named
 * preset or from the least-strain search over the places a hand goal leaves.
 *
 * A limb goal places the wrist or the ankle and leaves one freedom, the turn of
 * the middle joint about the line from the limb's root to its end. The hint
 * fixes it. An elbow's hint is a point beside the shoulder, stated in upper-arm
 * lengths outward, upward and forward of the shoulder's rest place and carried
 * by the posture's root rotation, so it follows a turned and a leaned trunk. A
 * knee's hint is a point one metre ahead of the knee's rest place along the
 * foot's heading, so the knee bends over the foot (Perry and Burnfield, Gait
 * Analysis, 2nd ed.).
 *
 * Use a preset (`arm`, `hang`) where the action names how the elbow stands,
 * `solve` where the hand goal alone should choose (the place of least joint
 * strain the ranges of motion and the trunk allow), and `level` or
 * `forearmLevel` where the action holds a segment level. A law passes its own
 * shares only where its action bends the limb another way, with the reason in
 * a comment.
 */
export namespace AutoMovieMotionHumanBend {
  /**
   * Place elbows on the two-bone circles of the hands' current goals, toward
   * directions in the chest frame. A wrist outside its reach keeps its hint.
   *
   * @param body The performer.
   * @param arms The arms and their requested directions, in read order.
   * @param surface The hand surface stated by the goals.
   * @returns A posture reader that replaces the eligible elbow hints.
   */
  export function preparePlacedElbows(
    body: IAutoMovieMotionHumanBody,
    arms: readonly IPlacedElbow[],
    surface: IAutoMovieMotionHumanHand.Surface,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
    const elbowOn = prepareElbowCircle(
      body.measure.upperArm,
      body.measure.forearm,
    );
    const resolveTrunk = prepareResolveHumanTrunk(body);
    const reaches = arms.map(({ side, direction }: IPlacedElbow) => ({
      limb: side === "left" ? "leftArm" as const : "rightArm" as const,
      shoulder: side === "left"
        ? AutoMovieEngineBoneIndex.leftUpperArm
        : AutoMovieEngineBoneIndex.rightUpperArm,
      place: HumanHand.preparePlace(body, side, surface, "relaxed"),
      direction,
    }));
    return (posture: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture => {
      const trunk: IAutoMovieResolvedBones = resolveTrunk(posture);
      const chest: IAutoMovieQuaternion = trunk[AutoMovieEngineBoneIndex.chest]!.worldRotation;
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
      for (const reach of reaches) {
        const goal: IAutoMovieHumanLimbGoal | undefined = limbs[reach.limb];
        if (goal === undefined || goal.rotation === undefined) continue;
        const shoulder: IAutoMovieVector3 = trunk[reach.shoulder]!.worldPosition;
        const wrist: IAutoMovieVector3 = reach.place(
          goal.point,
          goal.rotation,
        ).point;
        const outward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          AutoMovieEngineQuaternion.rotateVector(chest, reach.direction),
        );
        const elbow: IAutoMovieVector3 | undefined = elbowOn(
          shoulder,
          wrist,
          outward,
        );
        if (elbow !== undefined)
          limbs[reach.limb] = { ...goal, bend: elbow, elbow: "placed" };
      }
      return { ...posture, limbs };
    };
  }

  /** An arm and the chest-local direction of its placed elbow. */
  export interface IPlacedElbow {
    side: AutoMovieHumanSide;
    direction: IAutoMovieVector3;
  }

  /**
   * Fold both arms across the chest: where each palm lies on the other upper
   * arm, and the elbow each arm bends toward, set together for a body.
   *
   * Use it for folded arms at rest, waiting or listening: reach each hand to
   * its `palm` target with its `elbow` as the arm's pole
   * (`AutoMovieMotionHumanReach.both`), and close each hand on the other upper
   * arm with `AutoMovieMotionHumanHand.close` opened over it. Each palm lies on
   * the front of the other upper arm, fingers round its outside, the right
   * palm lower toward the left elbow and the left palm as far up the right
   * upper arm, so the right forearm lies over the left, in front of it, as
   * folded arms stack them. Each upper arm hangs forward by the least hang of
   * at least 20° whose forearms clear the trunk by the forearm's radius and
   * the skin's give, the right one farther by the least more that keeps the
   * forearms a diameter apart less that give, neither more than 0.9 of the
   * upper arm ahead (a design: no study measures folded arms; provisional).
   * Each elbow is placed in closed form on its two-bone circle, by the law of
   * cosines and the turn toward a pole, as ozz-animation's two-bone job
   * places a limb (`ik_two_bone_job.cc`, 744eb9d99f60, MIT), the two arms
   * placed in turn until neither elbow moves by more than the film's
   * refinement, a millimetre.
   *
   * Result: per side, the palm's place (`palm`, +Y the skin's outward
   * normal, +Z along the fingers) and the elbow (`elbow`), both on the
   * `chest` link so they ride the trunk, read on the body's quiet stance. No
   * refusal; skill and seed change nothing here.
   *
   * @param context The action's context.
   * @returns Each arm's palm place and elbow pole.
   */
  export function crossed(
    context: IAutoMovieMotionHumanActionContext,
  ): Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionHumanBend.ICrossedArm>> {
    const body: IAutoMovieMotionHumanBody = context.body;
    const posture: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
      ORIGIN,
      0,
    );
    const bones: IAutoMovieResolvedBones = preparePoseBones(body)(
      prepareResolveHumanPosture(body)(posture).pose,
    );
    const radius: number = body.measure.forearmRadius;
    const trunk: IAutoMovieMotionHumanColliders.IPlaced[] =
      prepareHumanColliderPlacement(body)(bones).filter(
      (segment: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
        segment.bone === "hips" ||
        segment.bone === "spine" ||
        segment.bone === "chest" ||
        segment.bone === "upperChest" ||
        segment.bone === "neck",
    );
    const left: IArm = crossedArm(body, bones, "left");
    const right: IArm = crossedArm(body, bones, "right");

    // The palms' move along the upper arms from `ALONG`: the right palm down
    // to the left elbow, the left palm up the right arm as far.
    const shift: number = (1 - ALONG) * Math.min(left.upper, right.upper);
    const leftPlace: (elbow: IAutoMovieVector3) => IPlace = preparePlace(
      left,
      right,
      right.shoulder,
      -shift,
    );
    const rightPlace: (elbow: IAutoMovieVector3) => IPlace = preparePlace(
      right,
      left,
      left.shoulder,
      shift,
    );
    const leftWrist: (at: IPlace) => IAutoMovieVector3 = prepareWrist(left);
    const rightWrist: (at: IPlace) => IAutoMovieVector3 = prepareWrist(right);
    const leftBent: (
      wrist: IAutoMovieVector3,
      toward: IAutoMovieVector3,
    ) => IAutoMovieVector3 = prepareBent(left);
    const rightBent: (
      wrist: IAutoMovieVector3,
      toward: IAutoMovieVector3,
    ) => IAutoMovieVector3 = prepareBent(right);

    // Both arms at their forward hangs, each elbow placed in closed form for
    // the wrist its palm sets on the other arm.
    function placed(forward: { left: number; right: number }): IPlacedArms {
      const poles: IPlacedArms["elbows"] = {
        left: pole(left, forward.left),
        right: pole(right, forward.right),
      };
      let elbows: IPlacedArms["elbows"] = poles;
      let places: IPlacedArms["places"] = laid(elbows);
      // Each wrist moves with the other elbow by at most its share along that
      // arm, so the turns converge; the cap only guards the loop.
      for (let i: number = 0; i < 64; ++i) {
        const next: IPlacedArms["elbows"] = {
          left: leftBent(leftWrist(places.left), poles.left),
          right: rightBent(rightWrist(places.right), poles.right),
        };
        const moved: number = Math.max(
          0,
          AutoMovieEngineVector3.distance(next.left, elbows.left),
          AutoMovieEngineVector3.distance(next.right, elbows.right),
        );
        elbows = next;
        places = laid(elbows);
        if (moved <= AutoMovieEngineFilmTolerance.REFINEMENT) break;
      }
      return { elbows, places };

      // Each palm on the other upper arm as the elbows stand.
      function laid(at: IPlacedArms["elbows"]): IPlacedArms["places"] {
        return { left: leftPlace(at.right), right: rightPlace(at.left) };
      }
    }
    // The forearms' axes, elbow to wrist.
    function forearms(at: IPlacedArms): IForearms {
      return {
        left: [at.elbows.left, leftWrist(at.places.left)],
        right: [at.elbows.right, rightWrist(at.places.right)],
      };
    }
    const overlaps: ReturnType<
      typeof AutoMovieEngineMath.prepareSegmentSegmentDistanceBelow
    > = AutoMovieEngineMath.prepareSegmentSegmentDistanceBelow(
      2 * radius - AutoMovieEngineFilmTolerance.SELF,
    );
    // The left arm at a forward hang and the right arm hung forward by the
    // least more that leaves the forearms' axes a diameter apart less the
    // skin, the right forearm in front, or as far forward as an arm may hang.
    function stacked(forward: number): IPlacedArms {
      const most: number = AHEAD * right.upper;
      function at(extra: number): IPlacedArms {
        return placed({
          left: forward,
          right: Math.min(most, forward + extra),
        });
      }
      return at(
        halve(0, Math.max(0, most - forward), (extra: number): boolean => {
          const axes: IForearms = forearms(at(extra));
          return overlaps(
            axes.left[0],
            axes.left[1],
            axes.right[0],
            axes.right[1],
          );
        }),
      );
    }
    // How far the nearer forearm's axis passes outside the trunk's colliders
    // by more than the forearm's radius.
    function clearance(at: IPlacedArms): number {
      const axes: IForearms = forearms(at);
      let least: number = Infinity;
      for (const axis of [axes.left, axes.right])
        for (const segment of trunk)
          for (const shape of segment.shapes)
            least = Math.min(
              least,
              AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape)(segment.pose)(axis[0], axis[1]) - radius,
            );
      return least;
    }
    const forward: number = halve(
      left.upper * Math.sin((FLEXION * Math.PI) / 180),
      AHEAD * left.upper,
      (value: number): boolean =>
        clearance(stacked(value)) < AutoMovieEngineFilmTolerance.SELF,
    );
    const folded: IPlacedArms = stacked(forward);

    // Both palms' places are stated on the chest, the bone both shoulders hang
    // from, so each rides the trunk as the arms do and neither waits on the
    // other arm.
    const on: (
      point: IAutoMovieVector3,
      rotation: IAutoMovieQuaternion,
    ) => IAutoMovieMotionFrameTarget = prepareOn(
      "chest",
      bones[AutoMovieEngineBoneIndex.chest]!,
    );
    return {
      left: {
        palm: on(folded.places.left.point, folded.places.left.frame),
        elbow: on(folded.elbows.left, IDENTITY),
      },
      right: {
        palm: on(folded.places.right.point, folded.places.right.frame),
        elbow: on(folded.elbows.right, IDENTITY),
      },
    };
  }

  /* The nearest point on a two-bone elbow circle toward a given direction. */
  function prepareElbowCircle(
    upper: number,
    fore: number,
  ): (
    shoulder: IAutoMovieVector3,
    wrist: IAutoMovieVector3,
    toward: IAutoMovieVector3,
  ) => IAutoMovieVector3 | undefined {
    const reach: number = upper + fore;
    const slack: number = Math.abs(upper - fore);
    const upperSquare: number = upper * upper;
    const foreSquare: number = fore * fore;
    return (shoulder, wrist, toward): IAutoMovieVector3 | undefined => {
      const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        wrist,
        shoulder,
      );
      const d: number = AutoMovieEngineVector3.length(span);
      if (d <= 1e-9 || d >= reach || d <= slack) return undefined;
      const axis: IAutoMovieVector3 = AutoMovieEngineVector3.scale(span, 1 / d);
      const along: number = (d * d + upperSquare - foreSquare) / (2 * d);
      const radius: number = Math.sqrt(
        Math.max(0, upperSquare - along * along),
      );
      const square: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        toward,
        AutoMovieEngineVector3.scale(
          axis,
          AutoMovieEngineVector3.dot(toward, axis),
        ),
      );
      if (AutoMovieEngineVector3.length(square) <= 1e-9) return undefined;
      return AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          shoulder,
          AutoMovieEngineVector3.scale(axis, along),
        ),
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.normalize(square),
          radius,
        ),
      );
    };
  }

  /** The elbow presets of `IAutoMovieMotionHumanBend.Arm`, as data. */
  export const ARMS: readonly IAutoMovieMotionHumanBend.Arm[] = [
    "hang",
    "tucked",
    "behind",
    "front",
    "folded",
    "forward",
    "akimbo",
    "raised",
  ];

  /**
   * The elbow presets, in upper-arm lengths from the shoulder's rest place
   * (provisional shares, each the value its first user was captured with):
   *
   * - `hang`: down, a little out and behind, as an unloaded arm hangs; the
   *   default of every reach;
   * - `tucked`: down and close to the flank, a hand in a pocket or a fist drawn
   *   back;
   * - `behind`: down and back, the hands met behind the body;
   * - `front`: down and slightly forward, the hands met in front of the body;
   * - `folded`: down and forward, a forearm laid across the body;
   * - `forward`: ahead of the shoulder and down, a hand at the chin or a guard;
   * - `akimbo`: out wide at waist height, a hand on the hip;
   * - `raised`: out wide above the shoulder, a hand behind the head.
   */
  export const ARM: Readonly<
    Record<IAutoMovieMotionHumanBend.Arm, IAutoMovieMotionHumanBend.IShares>
  > = {
    hang: { out: 0.4, up: -1, forward: -0.5 },
    tucked: { out: 0.35, up: -1, forward: -0.3 },
    behind: { out: 0.35, up: -0.9, forward: -0.4 },
    front: { out: 0.3, up: -0.9, forward: 0.1 },
    folded: { out: 0.3, up: -0.9, forward: 0.3 },
    forward: { out: 0.1, up: -0.8, forward: 0.6 },
    akimbo: { out: 0.9, up: -0.4, forward: -0.1 },
    raised: { out: 0.9, up: 0.5, forward: 0.3 },
  };

  /**
   * An elbow's bend hint from a preset.
   *
   * Closed form: the shoulder's rest place plus the shares times the upper
   * arm's length (outward mirrored by side), rotated by the posture's heading
   * and carried to its root. Pure.
   *
   * No refusal; skill and seed change nothing here.
   *
   * @param body The body.
   * @param side The arm.
   * @param preset A named preset or the shares themselves; `hang` when absent.
   * @param out Extra outward share of the upper arm, for a wider elbow than the
   *   preset's; 0 when absent.
   * @returns The reader, of the root and the heading that carry the trunk, a
   *   pitch and a roll left out counting as 0: the world point, metres.
   */
  export function prepareArm(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    preset: IAutoMovieMotionHumanBend.Arm | IAutoMovieMotionHumanBend.IShares = "hang",
    out: number = 0,
  ): (posture: ICarried) => IAutoMovieVector3 {
    const shares: IAutoMovieMotionHumanBend.IShares =
      typeof preset === "string" ? ARM[preset] : preset;
    const shoulder: IAutoMovieVector3 =
      body.rest[
        side === "left"
          ? AutoMovieEngineBoneIndex.leftUpperArm
          : AutoMovieEngineBoneIndex.rightUpperArm
      ]!;
    const sign: number = side === "left" ? 1 : -1;
    const length: number = body.measure.upperArm;
    const elbow: IAutoMovieVector3 = {
      x: shoulder.x + sign * (shares.out + out) * length,
      y: shoulder.y + shares.up * length,
      z: shoulder.z + shares.forward * length,
    };
    return (posture: ICarried): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        posture.root,
        AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading({
            yaw: posture.yaw,
            pitch: posture.pitch ?? 0,
            roll: posture.roll ?? 0,
          }),
          elbow,
        ),
      );
  }

  /**
   * The hint of an unloaded arm: `arm` with the `hang` preset, widened by a
   * share.
   *
   * No refusal; skill and seed change nothing here.
   *
   * @param body The body.
   * @param side The arm.
   * @param out Extra outward share of the upper arm; 0 when absent.
   * @returns The reader, of the root and the heading that carry the trunk: the
   *   world point, metres.
   */
  export function prepareHang(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    out: number = 0,
  ): (posture: ICarried) => IAutoMovieVector3 {
    return prepareArm(body, side, "hang", out);
  }

  /**
   * A knee's bend hint: one metre ahead of the knee's rest place along a
   * heading, opened away from the midline by a splay. Pure.
   *
   * No refusal; skill and seed change nothing here.
   *
   * @param body The body.
   * @param side The leg.
   * @param splay Degrees the knee opens away from the midline past the
   *   heading; 0 when absent.
   * @returns The reader, of the root and the heading that carry the knee's rest
   *   place and where the foot points, degrees about +Y, the posture's heading
   *   when absent: the world point, metres.
   */
  export function prepareKnee(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    splay: number = 0,
  ): (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
    heading?: number,
  ) => IAutoMovieVector3 {
    const rest: IAutoMovieVector3 =
      body.rest[
        side === "left"
          ? AutoMovieEngineBoneIndex.leftLowerLeg
          : AutoMovieEngineBoneIndex.rightLowerLeg
      ]!;
    const opened: number = side === "left" ? splay : -splay;
    return (
      posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
      heading: number = posture.yaw,
    ): IAutoMovieVector3 =>
      prepareHumanFramePoint({
        origin: prepareHumanFramePoint({
          origin: posture.root,
          yaw: posture.yaw,
        })(rest),
        yaw: heading + opened,
      })(FORWARD);
  }

  /**
   * The elbow place of least joint strain for a hand goal.
   *
   * A wrist's place leaves the elbow free on a circle about the line from the
   * shoulder to the wrist. The search bounds strain over swivel intervals
   * and refines eligible places. A place is allowed when the shoulder and the
   * elbow stay inside their ranges of motion and both arm segments clear the
   * trunk and the legs. Strain is the sum, over the shoulder's flexion,
   * abduction and twist, of the squared distance from the angle an unloaded
   * hanging arm has, each divided by half that axis's range. A hand rotation
   * adds the forearm's twist and the wrist's bend the rotation needs, each
   * squared and divided by half its range (weights 1, provisional). A place
   * whose forearm twist, wrist flexion or wrist deviation would come within the
   * search's reserve of the end of its range ranks behind every place that
   * makes the rotation, by the degrees left unmade.
   *
   * @param props The body, the arm and the `fallback`.
   * @returns The reader, of the posture or its trunk, the wrist's place and the
   *   hand's rotation: the elbow's place, world metres, usable as a bend hint;
   *   the `fallback` preset's hint when no place is allowed.
   * @throws {AutoMovieMotionHumanRefusal} `reach` on `elbow`, when the wrist is
   *   farther from the shoulder than the arm is long or no place on the circle
   *   is allowed, and no `fallback` is given.
   */
  export function prepareSolve(
    props: IFixed,
  ): (moment: IMoment) => IAutoMovieVector3 {
    const solve: ReturnType<typeof prepareStrainBend> = prepareStrainBend(
      props,
    );
    return (moment: IMoment): IAutoMovieVector3 => solve(moment, false)(moment);
  }

  /** One authored wrist and posture on the action clock. */
  export interface ISolveKey extends IMoment {
    /** Seconds from the action's start. */
    readonly time: number;
  }

  /**
   * Fit fixed wrist keys with the same strain, clearance and ROM as
   * `prepareSolve`. Consecutive keys on the same placed posture and trunk
   * share one prepared arm and collider sweep. Use `prepareSolve` for a
   * wrist or posture still live.
   *
   * @param props The body, the arm and the fallback.
   * @param keys Fixed requests in finite, strictly increasing action seconds.
   * @returns A reader of the stored hint in world metres at an exact key, or
   *   undefined elsewhere. Reading a key does not fit or interpolate it.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` for non-finite or
   *   non-increasing key times, or `reach` on `elbow` for a key without an
   *   allowed hint or fallback.
   */
  export function prepareSolveKeys(
    props: IFixed,
    keys: readonly ISolveKey[],
  ): (t: number) => IAutoMovieVector3 | undefined {
    if (keys.length === 0) return (): undefined => undefined;
    const times: readonly number[] = keys.map(
      ({ time }: ISolveKey): number => time,
    );
    for (const [index, time] of times.entries())
      if (!Number.isFinite(time) || (index > 0 && time <= times[index - 1]!))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `keys[${index}].time`,
          value: time,
          reason: "Bend key times must be finite and strictly increase",
          fix: "give each Bend key a distinct, finite, increasing action second",
        });
    const moments: readonly IMoment[] = keys.map(
      ({ posture, trunk, point, rotation }: ISolveKey): IMoment => ({
        posture,
        trunk,
        point,
        rotation,
      }),
    );
    const prepare: ReturnType<typeof prepareStrainBend> = prepareStrainBend(
      props,
    );
    const hints: Map<number, IAutoMovieVector3> = new Map();
    for (let first: number = 0; first < moments.length;) {
      const placed: IMoment = moments[first]!;
      let end: number = first + 1;
      while (
        end < moments.length &&
        moments[end]!.posture === placed.posture &&
        moments[end]!.trunk === placed.trunk
      )
        ++end;
      const solve: ReturnType<typeof prepare> = prepare(
        placed,
        end - first > 1,
      );
      for (let i: number = first; i < end; ++i)
        hints.set(times[i]!, solve(moments[i]!));
      first = end;
    }
    return (t: number): IAutoMovieVector3 | undefined => {
      const hint: IAutoMovieVector3 | undefined = hints.get(t);
      return hint === undefined ? undefined : { ...hint };
    };
  }

  /**
   * Prepare a fixed posture for several wrist goals on the same arm.
   *
   * The shoulder, arm chain and placed body colliders are shared by the
   * goals. Each goal uses `prepareSolve`'s strain and admission on its own
   * wrist circle. Use this stage when testing candidate wrists or rotations
   * at an authored key, then keep the admitted hint with that key.
   *
   * @param props The body, the arm and the `fallback`.
   * @returns The stage of the posture or its trunk, then the reader of a wrist
   *   place and optional hand rotation. The hint is in world metres.
   * @throws {AutoMovieMotionHumanRefusal} `reach` on `elbow` when reading a goal
   *   without an admissible place or a fallback.
   */
  export function prepareSolveAt(
    props: IFixed,
  ): (placed: IPlaced) => (goal: IGoal) => IAutoMovieVector3 {
    const solve: ReturnType<typeof prepareStrainBend> = prepareStrainBend(
      props,
    );
    return (placed: IPlaced) => solve(placed, true);
  }

  /**
   * The elbow place that holds the upper arm level for a hand goal: on the
   * circle the wrist's place leaves the elbow, the allowed place whose height
   * is nearest the shoulder's, as a salute, a toast and a shading hand hold the
   * arm. Where two places are as near, the one of less strain.
   *
   * @param props The body, the arm and the `fallback`.
   * @returns The reader, of the posture or its trunk, the wrist's place and the
   *   hand's rotation: the elbow's place, world metres, usable as a bend hint.
   * @throws {AutoMovieMotionHumanRefusal} `reach` on `elbow`, offering the
   *   `natural` elbow, when the wrist is out of reach or no place on the
   *   circle is allowed, and no `fallback` is given.
   */
  export function prepareLevel(
    props: IFixed,
  ): (moment: IMoment) => IAutoMovieVector3 {
    return prepareLevelled(
      props,
      "level",
      "upper arm",
      (chain: IHumanBendChain): number => chain.shoulder.y,
      () =>
        (candidate: IHumanBendSearchCandidate): number =>
          Math.min(candidate.strain, 10),
    );
  }

  /**
   * The elbow place that holds the forearm level for a hand goal: on the
   * circle the wrist's place leaves the elbow, the allowed place whose height
   * is nearest the wrist's, as a sculler draws the handles past the trunk with
   * the forearms level with them and the elbows out (Nolte, Rowing Faster, 2nd
   * ed., 2011, sculling technique). A level forearm leaves the elbow two
   * places, out to the arm's side or tucked across toward the body; where two
   * places are as near, the one farther out to the arm's own side.
   *
   * @param props The body, the arm and the `fallback`.
   * @returns The reader, of the posture or its trunk, the wrist's place and the
   *   hand's rotation: the elbow's place, world metres, usable as a bend hint.
   * @throws {AutoMovieMotionHumanRefusal} `reach` on `elbow`, offering the
   *   `natural` elbow, when the wrist is out of reach or no place on the
   *   circle is allowed, and no `fallback` is given.
   */
  export function prepareForearmLevel(
    props: IFixed,
  ): (moment: IMoment) => IAutoMovieVector3 {
    const outward: IAutoMovieVector3 = {
      x: props.side === "left" ? 1 : -1,
      y: 0,
      z: 0,
    };
    const length: number = props.body.measure.upperArm;
    return prepareLevelled(
      props,
      "forearm",
      "forearm",
      (_chain: IHumanBendChain, moment: IMoment): number => moment.point.y,
      (moment: IMoment) => {
        // The arm's own side, level, in the trunk's heading.
        const out: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading({
            yaw: moment.posture.yaw,
            pitch: moment.posture.pitch ?? 0,
            roll: moment.posture.roll ?? 0,
          }),
          outward,
        );
        return (candidate: IHumanBendSearchCandidate): number =>
          // Upper-arm lengths in from the farthest out an elbow stands.
          1 -
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(candidate.elbow, moment.point),
            out,
          ) /
            length;
      },
    );
  }

  /**
   * The strain of a hand goal with its elbow toward a given point: the key
   * `solve` minimises.
   *
   * No refusal; skill and seed change nothing here.
   *
   * @param props The body and the arm.
   * @returns The reader, of the posture or its trunk, the wrist's place and the
   *   hand's rotation, and of the point the elbow bends toward, world metres:
   *   the strain, unitless; `Infinity` when the wrist is out of reach or that
   *   elbow place is not allowed.
   */
  export function prepareStrain(
    props: Omit<IFixed, "fallback">,
  ): (moment: IMoment, bend: IAutoMovieVector3) => number {
    const search: ReturnType<typeof prepareSearchHumanBendSearch> =
      prepareSearchHumanBendSearch(props.body, props.side);
    return (moment: IMoment, bend: IAutoMovieVector3): number => {
      const found: IHumanBendSearchCandidate | string = search(moment)(
        moment,
        (
          chain: IHumanBendChain,
        ): ((candidate: IHumanBendSearchCandidate) => IHumanBendSearchScore) =>
          prepareHumanBendSide(chain.shoulder, moment.point, bend),
      );
      return typeof found === "string" || found.overshoot !== 0
        ? Infinity
        : found.strain;
    };
  }

  /**
   * An elbow place turned about the line from the shoulder to the wrist.
   *
   * No refusal; skill and seed change nothing here.
   *
   * @param props The body and the arm.
   * @returns The stage of the posture or its trunk and the wrist's place, which
   *   returns the reader of the elbow's place, world metres, and the turn,
   *   degrees, counter-clockwise seen from the wrist looking at the shoulder:
   *   the turned place, world metres, at the same distance from the line; the
   *   place itself when the rig has no such arm or the elbow lies on the line.
   */
  export function prepareTurn(
    props: Omit<IFixed, "fallback">,
  ): (
    moment: IMoment,
  ) => (elbow: IAutoMovieVector3, degrees: number) => IAutoMovieVector3 {
    const trunked: ReturnType<typeof prepareHumanBendTrunk> =
      prepareHumanBendTrunk(props.body);
    const chained: ReturnType<typeof prepareHumanBendChain> =
      prepareHumanBendChain(props.body, props.side);
    return (moment: IMoment) => {
      const chain: IHumanBendChain | null = chained(
        moment.trunk ?? trunked(moment.posture),
      );
      if (chain === null)
        return (elbow: IAutoMovieVector3): IAutoMovieVector3 => elbow;
      const axis: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        moment.point,
        chain.shoulder,
      );
      if (AutoMovieEngineVector3.length(axis) <= 1e-9)
        return (elbow: IAutoMovieVector3): IAutoMovieVector3 => elbow;
      // Rodrigues' rotation of the elbow's radial offset about the unit line
      // from the shoulder to the wrist; the foot of the perpendicular stays.
      const line: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(axis);
      return (elbow: IAutoMovieVector3, degrees: number): IAutoMovieVector3 => {
        const foot: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          chain.shoulder,
          AutoMovieEngineVector3.scale(
            line,
            AutoMovieEngineVector3.dot(
              AutoMovieEngineVector3.subtract(elbow, chain.shoulder),
              line,
            ),
          ),
        );
        const radial: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          elbow,
          foot,
        );
        if (AutoMovieEngineVector3.length(radial) <= 1e-9) return elbow;
        const angle: number = (degrees * Math.PI) / 180;
        return AutoMovieEngineVector3.add(
          foot,
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(radial, Math.cos(angle)),
            AutoMovieEngineVector3.scale(
              AutoMovieEngineVector3.cross(line, radial),
              Math.sin(angle),
            ),
          ),
        );
      };
    };
  }

  /**
   * The strain `solve` ranks elbow places by, for a limb fit that takes its
   * elbow's hint from its own swivel sweep: the fit's legal candidate of least
   * strain is the place `solve` would take, read on the fit's own chain.
   *
   * No refusal; skill and seed change nothing here.
   *
   * @param props The body, the arm and the hand's world rotation, when its turn
   *   counts as strain.
   * @returns The strain of a candidate from its upper arm's bone-local rotation
   *   and its lower arm's local and world rotations, or null when the rig has
   *   no arm chain.
   */
  export function strainOf(
    props: IAutoMovieMotionHumanHand.IStrainOfProps,
  ):
    | ((
        upper: IAutoMovieQuaternion,
        lower: IAutoMovieQuaternion,
        lowerWorld: IAutoMovieQuaternion,
      ) => number)
    | null {
    const strain: ReturnType<typeof prepareHumanBendSearchStrainOf> =
      prepareHumanBendSearchStrainOf(props.body, props.side);
    return strain === null ? null : strain(props.rotation);
  }

  /**
   * The shoulder angles of a body's unloaded hanging arm, the angles the strain
   * `solve` minimises is measured from: the wrist under the relaxed elbow, the
   * elbow on the `hang` preset's side of an upright trunk at the origin. A body
   * reads it once per side (`IAutoMovieMotionHumanBody.hanging`).
   *
   * No refusal; skill and seed change nothing here.
   *
   * @param body The body.
   * @param side The arm.
   * @returns The clinical angles, degrees, or null when the rig has no arm
   *   chain.
   */
  export function hanging(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): IAutoMovieResolvedJointAngles | null {
    const chain: IHumanBendChain | null = prepareHumanBendChain(
      body,
      side,
    )(
      prepareHumanBendTrunk(body)({
        root: { x: 0, y: 0, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        joints: {},
      }),
    );
    if (chain === null) return null;
    // The wrist under the elbow a standing posture relaxes the arm to
    // (`StandData.ELBOW`): the law of cosines on the two segments, as a share
    // of the straight arm.
    const upper: number = body.measure.upperArm;
    const fore: number = body.measure.forearm;
    const flexion: number = (STAND_ELBOW * Math.PI) / 180;
    const share: number =
      Math.sqrt(
        upper * upper + fore * fore + 2 * upper * fore * Math.cos(flexion),
      ) /
      (upper + fore);
    const point: IAutoMovieVector3 = {
      x: chain.shoulder.x,
      y: chain.shoulder.y - share * chain.span,
      z: chain.shoulder.z,
    };
    return (
      prepareHumanBendSweep(
        chain,
        body,
        side,
        null,
      )(
        point,
        undefined,
        prepareHumanBendSide(
          chain.shoulder,
          point,
          prepareArm(body, side, "hang")({
            root: { x: 0, y: 0, z: 0 },
            yaw: 0,
          }),
        ),
      )?.candidate.angles ?? null
    );
  }
}

/* Bind the arm, then the body at the key, before reading any candidate wrist. */
function prepareStrainBend(
  { body, side, fallback }: IFixed,
): (placed: IPlaced, shared: boolean) => (goal: IGoal) => IAutoMovieVector3 {
  const preset: ((posture: ICarried) => IAutoMovieVector3) | undefined =
    fallback === undefined
      ? undefined
      : AutoMovieMotionHumanBend.prepareArm(body, side, fallback);
  const search: ReturnType<typeof prepareSearchHumanBendSearch> =
    prepareSearchHumanBendSearch(body, side);
  const rank = (): typeof humanBendSearchStrained => humanBendSearchStrained;
  return (placed: IPlaced, shared: boolean) => {
    const sweep: ReturnType<typeof search> = search(placed, shared);
    const hint: IAutoMovieVector3 | undefined = shared
      ? preset?.(placed.posture)
      : undefined;
    return (goal: IGoal): IAutoMovieVector3 => {
      const found: IHumanBendSearchCandidate | string = sweep(goal, rank);
      if (typeof found !== "string" && found.overshoot === 0) return found.elbow;
      if (hint !== undefined) return { ...hint };
      if (preset !== undefined) return preset(placed.posture);
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "elbow",
        value: side,
        reason: `no elbow place reaches the ${side} hand: ${
          typeof found === "string"
            ? found
            : "every place leaves a joint out of range or the forearm inside the body"
        }`,
        fix: "move the target to where the arm can bend to it: nearer the shoulder's side and off the body",
      });
    };
  };
}

/*
 * The allowed elbow place on a hand goal's circle whose height is nearest a
 * height the prepared chain gives, a second key breaking a tie: the search of
 * `level` and `forearmLevel`. `value` is the refusal's value, `segment` the
 * arm segment held level, and `tie` is bounded so that it only breaks a tie.
 */
function prepareLevelled(
  props: IFixed,
  value: string,
  segment: string,
  height: (chain: IHumanBendChain, moment: IMoment) => number,
  tied: (moment: IMoment) => (candidate: IHumanBendSearchCandidate) => number,
): (moment: IMoment) => IAutoMovieVector3 {
  const fallback: ((posture: ICarried) => IAutoMovieVector3) | undefined =
    props.fallback === undefined
      ? undefined
      : AutoMovieMotionHumanBend.prepareArm(
          props.body,
          props.side,
          props.fallback,
        );
  const search: ReturnType<typeof prepareSearchHumanBendSearch> =
    prepareSearchHumanBendSearch(props.body, props.side);
  return (moment: IMoment): IAutoMovieVector3 => {
    const tie: (candidate: IHumanBendSearchCandidate) => number = tied(moment);
    const found: IHumanBendSearchCandidate | string = search(moment)(
      moment,
      (
        chain: IHumanBendChain,
      ): ((
        candidate: IHumanBendSearchCandidate,
      ) => IHumanBendSearchScore) => {
        const held: number = height(chain, moment);
        return (
          candidate: IHumanBendSearchCandidate,
        ): IHumanBendSearchScore => ({
          get overshoot(): number {
            return candidate.overshoot;
          },
          floor: candidate.floor,
          positive: candidate.positive,

          // Metres from the held height; the second key only breaks a tie.
          deviation: Math.abs(candidate.elbow.y - held) + 1e-4 * tie(candidate),
        });
      },
    );
    if (typeof found !== "string" && found.overshoot === 0) return found.elbow;
    if (fallback !== undefined) return fallback(moment.posture);
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "elbow",
      value,
      feasible: { kind: "alternatives", values: ["natural"] },
      reason: `no elbow place holds the ${props.side} ${segment} for this hand goal: ${
        typeof found === "string"
          ? found
          : "every place leaves a joint out of range or the forearm inside the body"
      }`,
      fix: "leave the elbow natural, or move the target to where the arm can bend to it",
    });
  };
}

/*
 * The least forward hang of each upper arm when the arms are crossed,
 * degrees (provisional).
 */
const FLEXION: number = 20;

/*
 * The farthest an elbow hangs ahead of its shoulder, as a share of the upper
 * arm: short of a level arm, so it still hangs (provisional).
 */
const AHEAD: number = 0.9;

/*
 * Where on the other upper arm a palm lies before the forearms are set one
 * over the other, as a share of the way from the shoulder to the elbow.
 */
const ALONG: number = 0.75;

/*
 * One arm's fixed geometry on the quiet stance.
 */
function crossedArm(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  side: AutoMovieHumanSide,
): IArm {
  const left: boolean = side === "left";
  const shoulder: IAutoMovieVector3 = bones[
    left
      ? AutoMovieEngineBoneIndex.leftUpperArm
      : AutoMovieEngineBoneIndex.rightUpperArm
  ]!.worldPosition;
  const elbow: IAutoMovieVector3 = bones[
    left
      ? AutoMovieEngineBoneIndex.leftLowerArm
      : AutoMovieEngineBoneIndex.rightLowerArm
  ]!.worldPosition;
  const palm: IAutoMovieMotionHumanHand.IFrame = HumanHand.prepareOffset(
    body,
    side,
    "palm",
    "relaxed",
  )();
  return {
    shoulder,
    upper: AutoMovieEngineVector3.distance(elbow, shoulder),
    lower: AutoMovieEngineVector3.distance(
      bones[
        left
          ? AutoMovieEngineBoneIndex.leftHand
          : AutoMovieEngineBoneIndex.rightHand
      ]!.worldPosition,
      elbow,
    ),
    outward: { x: left ? 1 : -1, y: 0, z: 0 },
    palm,
    radius: body.measure.upperArmRadius,
  };
}

/*
 * The elbow hung straight down and forward of its shoulder by a forward
 * hang: the pole its arm bends toward.
 */
function pole(arm: IArm, forward: number): IAutoMovieVector3 {
  return {
    x: arm.shoulder.x,
    y:
      arm.shoulder.y -
      Math.sqrt(Math.max(0, arm.upper * arm.upper - forward * forward)),
    z: arm.shoulder.z + forward,
  };
}

/*
 * A palm laid on the front of another upper arm, fingers round its outside,
 * `ALONG` of the way from its shoulder to its elbow moved toward the elbow by
 * a shift, within the upper arm.
 */
function preparePlace(
  arm: IArm,
  other: IArm,
  shoulder: IAutoMovieVector3,
  shift: number,
): (elbow: IAutoMovieVector3) => IPlace {
  const align: ReturnType<typeof prepareAlignHumanHandSurface> =
    prepareAlignHumanHandSurface(arm.palm);
  return (elbow: IAutoMovieVector3): IPlace => {
    const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      elbow,
      shoulder,
    );
    const length: number = AutoMovieEngineVector3.length(span);
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      span,
      1 / length,
    );
    const front: IAutoMovieVector3 = square(FORWARD, axis);
    const fingers: IAutoMovieVector3 = square(other.outward, front);
    const along: number = Math.max(0, Math.min(length, ALONG * length + shift));
    return {
      point: AutoMovieEngineVector3.addScaled(
        AutoMovieEngineVector3.addScaled(shoulder, axis, along),
        front,
        other.radius,
      ),
      frame: basis(front, fingers),
      // The hand turned as the reaching command lays it on the frame
      // (`motionHumanReachTrajectory`): a contact turns the frame half a turn
      // about +Z, so the palm's normal runs into the skin, against +Y, and the
      // fingers along +Z.
      hand: align({
        normal: AutoMovieEngineVector3.scale(front, -1),
        forward: fingers,
      }),
    };
  };
}

/*
 * The wrist of a hand laid on its place.
 */
function prepareWrist(arm: IArm): (at: IPlace) => IAutoMovieVector3 {
  const place: ReturnType<typeof preparePlaceHumanHandSurface> =
    preparePlaceHumanHandSurface(arm.palm.point);
  return (at: IPlace): IAutoMovieVector3 => place(at.point, at.hand).point;
}

/*
 * The elbow of an arm whose wrist reaches a point, on its two-bone circle
 * nearest a pole: the law of cosines lifts the upper arm off the
 * shoulder-to-wrist line, toward the pole's side of it.
 */
function prepareBent(
  arm: IArm,
): (
  wrist: IAutoMovieVector3,
  toward: IAutoMovieVector3,
) => IAutoMovieVector3 {
  const solve: ReturnType<
    typeof AutoMovieEngineKinematics.prepareSolveTwoBoneIK
  > = AutoMovieEngineKinematics.prepareSolveTwoBoneIK(arm.upper, arm.lower);
  return (
    wrist: IAutoMovieVector3,
    toward: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      wrist,
      arm.shoulder,
    );
    const distance: number = AutoMovieEngineVector3.length(reach);
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      reach,
      1 / distance,
    );
    const lift: number = (solve(distance).lift * Math.PI) / 180;
    const side: IAutoMovieVector3 = square(
      AutoMovieEngineVector3.subtract(toward, arm.shoulder),
      line,
    );
    return AutoMovieEngineVector3.addScaled(
      AutoMovieEngineVector3.addScaled(
        arm.shoulder,
        line,
        arm.upper * Math.cos(lift),
      ),
      side,
      arm.upper * Math.sin(lift),
    );
  };
}

/*
 * A world frame of the quiet stance as an offset on one of its links.
 */
function prepareOn(
  link: AutoMovieHumanoidBone,
  bone: IAutoMovieResolvedBone,
): (
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
) => IAutoMovieMotionFrameTarget {
  const unturn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    bone.worldRotation,
  );
  return (
    point: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieMotionFrameTarget => ({
    type: "offset",
    of: { type: "link", link },
    transform: {
      position: AutoMovieEngineQuaternion.rotateVector(
        unturn,
        AutoMovieEngineVector3.subtract(point, bone.worldPosition),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(unturn, rotation),
      ),
    },
  });
}

/*
 * The least value in a range at which a monotone condition stops holding: the
 * low end when it never holds, the high end when it always does, and between
 * them the engine's bracketed bisection (`AutoMovieEngineMath.bracketedBisection`,
 * the one owner of a yes-or-no boundary) to the film's refinement
 * (`AutoMovieEngineFilmTolerance.REFINEMENT`, a millimetre), the finest a
 * position is refined to.
 */
function halve(
  low: number,
  high: number,
  short: (value: number) => boolean,
): number {
  if (!short(low)) return low;
  if (short(high)) return high;
  return AutoMovieEngineMath.bracketedBisection(
    short,
    low,
    high,
    AutoMovieEngineFilmTolerance.REFINEMENT,
  );
}

/*
 * A direction made square to a unit axis, unit length.
 */
function square(
  direction: IAutoMovieVector3,
  axis: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      direction,
      AutoMovieEngineVector3.scale(
        axis,
        AutoMovieEngineVector3.dot(direction, axis),
      ),
    ),
  );
}

/*
 * The rotation taking +Y to a unit normal and +Z to a unit direction square
 * to it: the shortest turn of +Y onto the normal, then the turn about the
 * normal that brings the carried +Z onto the direction.
 */
function basis(
  normal: IAutoMovieVector3,
  forward: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const tilt: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
    AutoMovieEngineVector3.cross(UP, normal),
  )((Math.acos(Math.max(-1, Math.min(1, normal.y))) * 180) / Math.PI);
  const carried: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    tilt,
    FORWARD,
  );
  const spin: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
    normal,
  )(
    (Math.atan2(
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.cross(carried, forward),
        normal,
      ),
      AutoMovieEngineVector3.dot(carried, forward),
    ) *
      180) /
      Math.PI,
  );
  return AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(spin, tilt),
  );
}

/*
 * The quiet stance's floor point.
 */
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/*
 * World up.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * The quiet stance's heading, +Z at the origin; +X is the body's left.
 */
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/*
 * No turn.
 */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/*
 * The root and the heading that carry a trunk.
 */
type ICarried = Pick<IAutoMovieMotionHumanPosture, "root" | "yaw"> &
  Partial<Pick<IAutoMovieMotionHumanPosture, "pitch" | "roll">>;

/*
 * What every moment of an elbow search has the same.
 */
type IFixed = Pick<
  IAutoMovieMotionHumanBend.ISolve,
  "body" | "side" | "fallback"
>;

/*
 * What an elbow search reads at one moment.
 */
type IMoment = IPlaced & IGoal;

/* The posture on which a set of wrist goals is fitted. */
type IPlaced = Pick<IAutoMovieMotionHumanBend.ISolve, "posture" | "trunk">;

/* A wrist's world point and optional world rotation from rest. */
type IGoal = Pick<IAutoMovieMotionHumanBend.ISolve, "point" | "rotation">;

/*
 * One arm's fixed geometry on the quiet stance, world metres.
 */
interface IArm {
  /*
   * The shoulder joint.
   */
  shoulder: IAutoMovieVector3;

  /*
   * The upper arm's length, shoulder to elbow.
   */
  upper: number;

  /*
   * The forearm's length, elbow to wrist.
   */
  lower: number;

  /*
   * The arm side's outward direction.
   */
  outward: IAutoMovieVector3;

  /*
   * The relaxed palm's place in the hand.
   */
  palm: IAutoMovieMotionHumanHand.IFrame;

  /*
   * The upper arm's measured radius, where the other palm lies.
   */
  radius: number;
}

/*
 * One palm's place on the other upper arm, world.
 */
interface IPlace {
  /*
   * The palm's place, metres.
   */
  point: IAutoMovieVector3;

  /*
   * The place's frame turn: +Y the skin's normal, +Z the fingers.
   */
  frame: IAutoMovieQuaternion;

  /*
   * The hand's turn laid on that frame.
   */
  hand: IAutoMovieQuaternion;
}

/*
 * A forearm's axis, elbow to wrist, world metres.
 */
type IAxis = readonly [IAutoMovieVector3, IAutoMovieVector3];

/*
 * Both forearms' axes.
 */
interface IForearms {
  left: IAxis;
  right: IAxis;
}

/*
 * Both arms placed at their forward hangs.
 */
interface IPlacedArms {
  /*
   * Each elbow, world metres.
   */
  elbows: { left: IAutoMovieVector3; right: IAutoMovieVector3 };

  /*
   * Each palm's place on the other upper arm.
   */
  places: { left: IPlace; right: IPlace };
}
