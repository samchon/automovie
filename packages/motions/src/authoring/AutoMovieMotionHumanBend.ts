import {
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
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedJointAngles,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanBendSearchHanging, humanBendSearchStrainOf, searchHumanBendSearch } from "../compose/internal/AutoMovieMotionHumanBendSearch";
import type { IHumanBendSearchCandidate, IHumanBendSearchScore } from "../compose/internal/AutoMovieMotionHumanBendSearch";
import { motionHumanBendChain } from "../compose/internal/motionHumanBendChain";
import { motionHumanBendPreparation } from "../compose/internal/motionHumanBendPreparation";
import { motionHumanBendTrack } from "../compose/internal/motionHumanBendTrack";
import { standPosture } from "../compose/locomotion/stand";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanFrame } from "../posture/internal/HumanFrame";
import { HumanHand } from "../posture/internal/HumanHand";
import { alignHumanHandSurface } from "../posture/internal/alignHumanHandSurface";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import { placeHumanHandSurface } from "../posture/internal/placeHumanHandSurface";
import { poseBones } from "../posture/internal/poseBones";
import { resolveHumanPosture } from "../posture/internal/resolveHumanPosture";
import type { IHumanBendChain } from "../compose/internal/IHumanBendChain";
import { humanBendPreparationBoth } from "../compose/internal/motionHumanBendPreparation";
import { HumanColliderPlacement } from "../posture/internal/HumanColliderPlacement";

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
 * strain the ranges of motion and the trunk allow), `level` or `forearmLevel`
 * where the action holds a segment level, and `track` for a primitive that asks
 * an elbow at every second it writes. A law passes its own shares only where
 * its action bends the limb another way, with the reason in a comment.
 */
export namespace AutoMovieMotionHumanBend {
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
    const posture: IAutoMovieMotionHumanPosture = standPosture(body, ORIGIN, 0);
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
      body,
      resolveHumanPosture(body, posture).pose,
    );
    const radius: number = body.measure.forearmRadius;
    const trunk: IAutoMovieMotionHumanColliders.IPlaced[] = HumanColliderPlacement(
      body,
      bones,
    ).filter((segment: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
      TRUNK.has(segment.bone),
    );
    const arms: Record<AutoMovieHumanSide, IArm> = {
      left: crossedArm(body, bones, "left"),
      right: crossedArm(body, bones, "right"),
    };

    // The palms' move along the upper arms from `ALONG`: the right palm down
    // to the left elbow, the left palm up the right arm as far.
    const shift: number =
      (1 - ALONG) * Math.min(arms.left.upper, arms.right.upper);

    // Both arms at their forward hangs, each elbow placed in closed form for
    // the wrist its palm sets on the other arm.
    function placed(
      forward: Readonly<Record<AutoMovieHumanSide, number>>,
    ): IPlacedArms {
      const poles: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
        left: pole(arms.left, forward.left),
        right: pole(arms.right, forward.right),
      };
      const elbows: Record<AutoMovieHumanSide, IAutoMovieVector3> = { ...poles };
      let places: Record<AutoMovieHumanSide, IPlace> = laid(elbows);
      // Each wrist moves with the other elbow by at most its share along that
      // arm, so the turns converge; the cap only guards the loop.
      for (let i: number = 0; i < 64; ++i) {
        let moved: number = 0;
        for (const side of SIDES) {
          const next: IAutoMovieVector3 = bent(
            arms[side],
            wrist(arms[side], places[side]),
            poles[side],
          );
          moved = Math.max(
            moved,
            AutoMovieEngineVector3.distance(next, elbows[side]),
          );
          elbows[side] = next;
        }
        places = laid(elbows);
        if (moved <= AutoMovieEngineFilmTolerance.REFINEMENT) break;
      }
      return { elbows, places };

      // Each palm on the other upper arm as the elbows stand.
      function laid(
        at: Record<AutoMovieHumanSide, IAutoMovieVector3>,
      ): Record<AutoMovieHumanSide, IPlace> {
        return {
          left: place(
            arms.left,
            arms.right,
            arms.right.shoulder,
            at.right,
            -shift,
          ),
          right: place(arms.right, arms.left, arms.left.shoulder, at.left, shift),
        };
      }
    }
    // The forearms' axes, elbow to wrist.
    function forearms(at: IPlacedArms): Record<AutoMovieHumanSide, IAxis> {
      return {
        left: [at.elbows.left, wrist(arms.left, at.places.left)],
        right: [at.elbows.right, wrist(arms.right, at.places.right)],
      };
    }
    // The left arm at a forward hang and the right arm hung forward by the
    // least more that leaves the forearms' axes a diameter apart less the
    // skin, the right forearm in front, or as far forward as an arm may hang.
    function stacked(forward: number): IPlacedArms {
      const most: number = AHEAD * arms.right.upper;
      function at(extra: number): IPlacedArms {
        return placed({ left: forward, right: Math.min(most, forward + extra) });
      }
      return at(
        halve(0, Math.max(0, most - forward), (extra: number): boolean => {
          const axes: Record<AutoMovieHumanSide, IAxis> = forearms(at(extra));
          return (
            AutoMovieEngineMath.segmentSegmentDistance(
              axes.left[0],
              axes.left[1],
              axes.right[0],
              axes.right[1],
            ) <
            2 * radius - AutoMovieEngineFilmTolerance.SELF
          );
        }),
      );
    }
    // How far the nearer forearm's axis passes outside the trunk's colliders
    // by more than the forearm's radius.
    function clearance(at: IPlacedArms): number {
      const axes: Record<AutoMovieHumanSide, IAxis> = forearms(at);
      let least: number = Infinity;
      for (const side of SIDES)
        for (const segment of trunk)
          for (const shape of segment.shapes)
            least = Math.min(
              least,
              AutoMovieEnginePhysics.physicalShapeSegmentDistance(
                segment.pose,
                shape,
                axes[side][0],
                axes[side][1],
              ) - radius,
            );
      return least;
    }
    const forward: number = halve(
      arms.left.upper * Math.sin((FLEXION * Math.PI) / 180),
      AHEAD * arms.left.upper,
      (value: number): boolean =>
        clearance(stacked(value)) < AutoMovieEngineFilmTolerance.SELF,
    );
    const folded: IPlacedArms = stacked(forward);

    // Both palms' places are stated on the chest, the bone both shoulders hang
    // from, so each rides the trunk as the arms do and neither waits on the
    // other arm.
    const chest: IAutoMovieResolvedBone = bones.get("chest")!;
    return {
      left: {
        palm: on(
          "chest",
          chest,
          folded.places.left.point,
          folded.places.left.frame,
        ),
        elbow: on("chest", chest, folded.elbows.left, IDENTITY),
      },
      right: {
        palm: on(
          "chest",
          chest,
          folded.places.right.point,
          folded.places.right.frame,
        ),
        elbow: on("chest", chest, folded.elbows.right, IDENTITY),
      },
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
   * @param posture The root and the heading that carry the trunk; a pitch and
   *   a roll left out count as 0.
   * @param side The arm.
   * @param preset A named preset or the shares themselves; `hang` when absent.
   * @param out Extra outward share of the upper arm, for a wider elbow than the
   *   preset's; 0 when absent.
   * @returns The world point, metres.
   */
  export function arm(
    body: IAutoMovieMotionHumanBody,
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw"> &
      Partial<Pick<IAutoMovieMotionHumanPosture, "pitch" | "roll">>,
    side: AutoMovieHumanSide,
    preset: IAutoMovieMotionHumanBend.Arm | IAutoMovieMotionHumanBend.IShares = "hang",
    out: number = 0,
  ): IAutoMovieVector3 {
    const shares: IAutoMovieMotionHumanBend.IShares =
      typeof preset === "string" ? ARM[preset] : preset;
    const shoulder: IAutoMovieVector3 = body.rest.get(`${side}UpperArm`)!;
    const sign: number = side === "left" ? 1 : -1;
    const length: number = body.measure.upperArm;
    return AutoMovieEngineVector3.add(
      posture.root,
      AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading({
          yaw: posture.yaw,
          pitch: posture.pitch ?? 0,
          roll: posture.roll ?? 0,
        }),
        {
          x: shoulder.x + sign * (shares.out + out) * length,
          y: shoulder.y + shares.up * length,
          z: shoulder.z + shares.forward * length,
        },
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
   * @param posture The root and the heading that carry the trunk.
   * @param side The arm.
   * @param out Extra outward share of the upper arm; 0 when absent.
   * @returns The world point, metres.
   */
  export function hang(
    body: IAutoMovieMotionHumanBody,
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw"> &
      Partial<Pick<IAutoMovieMotionHumanPosture, "pitch" | "roll">>,
    side: AutoMovieHumanSide,
    out: number = 0,
  ): IAutoMovieVector3 {
    return arm(body, posture, side, "hang", out);
  }

  /**
   * A knee's bend hint: one metre ahead of the knee's rest place along a
   * heading, opened away from the midline by a splay. Pure.
   *
   * No refusal; skill and seed change nothing here.
   *
   * @param body The body.
   * @param posture The root and the heading that carry the knee's rest place.
   * @param side The leg.
   * @param heading Where the foot points, degrees about +Y; the posture's
   *   heading when absent.
   * @param splay Degrees the knee opens away from the midline past that
   *   heading; 0 when absent.
   * @returns The world point, metres.
   */
  export function knee(
    body: IAutoMovieMotionHumanBody,
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
    side: AutoMovieHumanSide,
    heading: number = posture.yaw,
    splay: number = 0,
  ): IAutoMovieVector3 {
    return HumanFrame.point(
      {
        origin: HumanFrame.point(
          { origin: posture.root, yaw: posture.yaw },
          body.rest.get(`${side}LowerLeg`)!,
        ),
        yaw: heading + (side === "left" ? splay : -splay),
      },
      { x: 0, y: 0, z: 1 },
    );
  }

  /**
   * One arm's elbow search prepared for a fixed body, trunk posture and side:
   * the trunk's colliders and the arm chain are built once, and each
   * `solve` and `strain` read on it gives what the one-shot `solve` and
   * `strain` give. Prepare once per body and posture where many hand goals
   * are asked on one trunk.
   *
   * No refusal; skill and seed change nothing here.
   *
   * @param fixed The body, the trunk posture and the arm.
   * @returns The prepared search.
   */
  export function prepare(
    fixed: Pick<IAutoMovieMotionHumanBend.ISolve, "body" | "posture" | "side">,
  ): IAutoMovieMotionHumanBend.IPreparedArm {
    return motionHumanBendPreparation(fixed);
  }

  /**
   * Both arms' elbow searches prepared on one trunk, sharing its geometry.
   *
   * No refusal; skill and seed change nothing here.
   *
   * @param fixed The body and the trunk posture.
   * @param resolution The trunk sampling resolution; the search's own when
   *   absent.
   * @returns The prepared searches, by side.
   */
  export function prepareBoth(
    fixed: Pick<IAutoMovieMotionHumanBend.ISolve, "body" | "posture">,
    resolution?: IAutoMoviePoseResolution.ISource,
  ): IAutoMovieMotionHumanBend.IPreparedArms {
    return humanBendPreparationBoth(fixed, resolution);
  }

  /**
   * The elbow place of least joint strain for a hand goal.
   *
   * A wrist's place leaves the elbow free on a circle about the line from the
   * shoulder to the wrist. Every place on it is tried at one degree steps and
   * refined between steps. A place is allowed when the shoulder and the elbow
   * stay inside their ranges of motion and the upper arm and the forearm clear
   * the trunk and the legs. Strain is the sum, over the shoulder's flexion,
   * abduction and twist, of the squared distance from the angle an unloaded
   * hanging arm has, each divided by half that axis's range. A hand rotation
   * adds the forearm's twist and the wrist's bend the rotation needs, each
   * squared and divided by half its range (weights 1, provisional). A place
   * whose forearm twist, wrist flexion or wrist deviation would come within the
   * search's reserve of the end of its range ranks behind every place that
   * makes the rotation, by the degrees left unmade.
   *
   * @param props The request.
   * @returns The elbow's place, world metres, usable as a bend hint; the
   *   `fallback` preset's hint when no place is allowed.
   * @throws {AutoMovieMotionHumanRefusal} `reach` on `elbow`, when the wrist is
   *   farther from the shoulder than the arm is long or no place on the circle
   *   is allowed, and no `fallback` is given.
   */
  export function solve(
    props: IAutoMovieMotionHumanBend.ISolve,
  ): IAutoMovieVector3 {
    return prepare(props).solve(props);
  }

  /**
   * The elbow place that holds the upper arm level for a hand goal: on the
   * circle the wrist's place leaves the elbow, the allowed place whose height
   * is nearest the shoulder's, as a salute, a toast and a shading hand hold the
   * arm. Where two places are as near, the one of less strain.
   *
   * @param props The request.
   * @returns The elbow's place, world metres, usable as a bend hint.
   * @throws {AutoMovieMotionHumanRefusal} `reach` on `elbow`, offering the
   *   `natural` elbow, when the wrist is out of reach or no place on the
   *   circle is allowed, and no `fallback` is given.
   */
  export function level(
    props: IAutoMovieMotionHumanBend.ISolve,
  ): IAutoMovieVector3 {
    return levelled(
      props,
      "level",
      "upper arm",
      (chain: IHumanBendChain): number => chain.shoulder.y,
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
   * @param props The request.
   * @returns The elbow's place, world metres, usable as a bend hint.
   * @throws {AutoMovieMotionHumanRefusal} `reach` on `elbow`, offering the
   *   `natural` elbow, when the wrist is out of reach or no place on the
   *   circle is allowed, and no `fallback` is given.
   */
  export function forearmLevel(
    props: IAutoMovieMotionHumanBend.ISolve,
  ): IAutoMovieVector3 {
    // The arm's own side, level, in the trunk's heading.
    const out: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading({
        yaw: props.posture.yaw,
        pitch: props.posture.pitch ?? 0,
        roll: props.posture.roll ?? 0,
      }),
      { x: props.side === "left" ? 1 : -1, y: 0, z: 0 },
    );
    const length: number = props.body.measure.upperArm;
    return levelled(
      props,
      "forearm",
      "forearm",
      (): number => props.point.y,
      (candidate: IHumanBendSearchCandidate): number =>
        // Upper-arm lengths in from the farthest out an elbow stands.
        1 -
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(candidate.elbow, props.point),
          out,
        ) /
          length,
    );
  }

  /**
   * The strain of a hand goal with its elbow toward a given point: the key
   * `solve` minimises.
   *
   * No refusal; skill and seed change nothing here.
   *
   * @param props The request; its `fallback` is not read.
   * @param bend The point the elbow bends toward, world metres.
   * @returns The strain, unitless; `Infinity` when the wrist is out of reach or
   *   that elbow place is not allowed.
   */
  export function strain(
    props: IAutoMovieMotionHumanBend.ISolve,
    bend: IAutoMovieVector3,
  ): number {
    return prepare(props).strain(props, bend);
  }

  /**
   * An elbow place turned about the line from the shoulder to the wrist.
   *
   * No refusal; skill and seed change nothing here.
   *
   * @param props The request; its `fallback` is not read.
   * @param elbow The elbow's place, world metres.
   * @param degrees The turn, counter-clockwise seen from the wrist looking at
   *   the shoulder.
   * @returns The turned place, world metres, at the same distance from the
   *   line; the place itself when the rig has no such arm or the elbow lies on
   *   the line.
   */
  export function turn(
    props: IAutoMovieMotionHumanBend.ISolve,
    elbow: IAutoMovieVector3,
    degrees: number,
  ): IAutoMovieVector3 {
    const chain: IHumanBendChain | null = motionHumanBendChain(
      props.body,
      props.posture,
      props.side,
    );
    if (chain === null) return elbow;
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      props.point,
      chain.shoulder,
    );
    if (AutoMovieEngineVector3.length(axis) <= 1e-9) return elbow;
    // Rodrigues' rotation of the elbow's radial offset about the unit line
    // from the shoulder to the wrist; the foot of the perpendicular stays.
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(axis);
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
    return humanBendSearchStrainOf(
      props.body,
      props.side,
      props.rotation,
    );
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
    return humanBendSearchHanging(
      body,
      side,
      arm(body, { root: { x: 0, y: 0, z: 0 }, yaw: 0 }, side, "hang"),
    );
  }

  /**
   * The elbow of least strain of an arm a primitive writes over a span, solved
   * once when the action is planned and continued through the span, in place
   * of one cold `solve` per evaluated second.
   *
   * On the frame grid the arm planner's holds are sampled on, from `from`, the
   * track keeps each knot's swivel and bend branch: the first solved cold, each
   * later one continued from the knot before it. A read at any second
   * continues from the seed interpolated between its two knots, so the elbow is
   * a function of the second alone, whatever order the seconds are read in, and
   * at every second it is a continued solve of that second's own goal. Where a
   * knot is missing, the two differ in bend branch, the continued place is not
   * allowed or `prepare` has not run, the read is `solve` itself.
   *
   * No refusal; skill and seed change nothing here.
   *
   * @param props The body, the arm, the span, the wrist goal and the fallback.
   * @returns The track: `prepare` for the primitive's preparation, `elbow` for
   *   its writer.
   */
  export function track(
    props: IAutoMovieMotionHumanBend.ITrackProps,
  ): IAutoMovieMotionHumanBend.ITrack {
    return motionHumanBendTrack(props);
  }
}

/*
 * The allowed elbow place on a hand goal's circle whose height is nearest a
 * height the prepared chain gives, a second key breaking a tie: the search of
 * `level` and `forearmLevel`. `value` is the refusal's value, `segment` the
 * arm segment held level, and `tie` is bounded so that it only breaks a tie.
 */
function levelled(
  props: IAutoMovieMotionHumanBend.ISolve,
  value: string,
  segment: string,
  height: (chain: IHumanBendChain) => number,
  tie: (candidate: IHumanBendSearchCandidate) => number,
): IAutoMovieVector3 {
  const found: IHumanBendSearchCandidate | string =
    searchHumanBendSearch(
      props,
      (
        chain: IHumanBendChain,
      ): ((
        candidate: IHumanBendSearchCandidate,
      ) => IHumanBendSearchScore) => {
        const held: number = height(chain);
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
  if (props.fallback !== undefined)
    return AutoMovieMotionHumanBend.arm(
      props.body,
      props.posture,
      props.side,
      props.fallback,
    );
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
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  side: AutoMovieHumanSide,
): IArm {
  const shoulder: IAutoMovieVector3 = bones.get(
    `${side}UpperArm`,
  )!.worldPosition;
  const elbow: IAutoMovieVector3 = bones.get(`${side}LowerArm`)!.worldPosition;
  const palm: IAutoMovieMotionHumanHand.IFrame = HumanHand.offset(
    body,
    side,
    "palm",
    "relaxed",
  );
  return {
    shoulder,
    upper: AutoMovieEngineVector3.distance(elbow, shoulder),
    lower: AutoMovieEngineVector3.distance(
      bones.get(`${side}Hand`)!.worldPosition,
      elbow,
    ),
    outward: { x: side === "left" ? 1 : -1, y: 0, z: 0 },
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
function place(
  arm: IArm,
  other: IArm,
  shoulder: IAutoMovieVector3,
  elbow: IAutoMovieVector3,
  shift: number,
): IPlace {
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
  const along: number = Math.max(
    0,
    Math.min(length, ALONG * length + shift),
  );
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
    hand: alignHumanHandSurface(arm.palm, {
      normal: AutoMovieEngineVector3.scale(front, -1),
      forward: fingers,
    }),
  };
}

/*
 * The wrist of a hand laid on its place.
 */
function wrist(arm: IArm, at: IPlace): IAutoMovieVector3 {
  return placeHumanHandSurface(arm.palm.point, at.point, at.hand).point;
}

/*
 * The elbow of an arm whose wrist reaches a point, on its two-bone circle
 * nearest a pole: the law of cosines lifts the upper arm off the
 * shoulder-to-wrist line, toward the pole's side of it.
 */
function bent(
  arm: IArm,
  wrist: IAutoMovieVector3,
  toward: IAutoMovieVector3,
): IAutoMovieVector3 {
  const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    wrist,
    arm.shoulder,
  );
  const distance: number = AutoMovieEngineVector3.length(reach);
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    reach,
    1 / distance,
  );
  const lift: number =
    (AutoMovieEngineKinematics.solveTwoBoneIK(arm.upper, arm.lower, distance)
      .lift *
      Math.PI) /
    180;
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
}

/*
 * A world frame of the quiet stance as an offset on one of its links.
 */
function on(
  link: AutoMovieHumanoidBone,
  bone: IAutoMovieResolvedBone,
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieMotionFrameTarget {
  const unturn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    bone.worldRotation,
  );
  return {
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
  };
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
  const tilt: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    AutoMovieEngineVector3.cross(UP, normal),
    (Math.acos(Math.max(-1, Math.min(1, normal.y))) * 180) / Math.PI,
  );
  const carried: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    tilt,
    FORWARD,
  );
  const spin: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    normal,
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
 * The trunk's bones, whose colliders the crossed forearms clear.
 */
const TRUNK: ReadonlySet<AutoMovieHumanoidBone> =
  new Set<AutoMovieHumanoidBone>([
    "hips",
    "spine",
    "chest",
    "upperChest",
    "neck",
  ]);

/*
 * Both sides, in placing order.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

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
 * Both arms placed at their forward hangs.
 */
interface IPlacedArms {
  /*
   * Each elbow, world metres.
   */
  elbows: Record<AutoMovieHumanSide, IAutoMovieVector3>;

  /*
   * Each palm's place on the other upper arm.
   */
  places: Record<AutoMovieHumanSide, IPlace>;
}
