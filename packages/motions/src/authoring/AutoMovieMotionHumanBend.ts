import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanBendSearchHanging, humanBendSearchStrainOf, searchHumanBendSearch } from "../compose/internal/AutoMovieMotionHumanBendSearch";
import type { IHumanBendSearchCandidate, IHumanBendSearchScore } from "../compose/internal/AutoMovieMotionHumanBendSearch";
import { motionHumanBendChain } from "../compose/internal/motionHumanBendChain";
import { motionHumanBendPreparation } from "../compose/internal/motionHumanBendPreparation";
import { motionHumanBendTrack } from "../compose/internal/motionHumanBendTrack";
import { restCrossedArms } from "../compose/internal/restCrossedArms";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanFrame } from "../posture/internal/HumanFrame";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";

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
   * `chest` link so they ride the trunk; prepared once per body and read on
   * its quiet stance. No refusal; skill and seed change nothing here.
   *
   * @param context The action's context.
   * @returns Each arm's palm place and elbow pole.
   */
  export function crossed(
    context: IAutoMovieMotionHumanActionContext,
  ): Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionHumanBend.ICrossedArm>> {
    return restCrossedArms(context.body);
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
    return motionHumanBendPreparation.both(fixed, resolution);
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
      (chain: motionHumanBendChain.IChain): number => chain.shoulder.y,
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
    const chain: motionHumanBendChain.IChain | null = motionHumanBendChain(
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
  height: (chain: motionHumanBendChain.IChain) => number,
  tie: (candidate: IHumanBendSearchCandidate) => number,
): IAutoMovieVector3 {
  const found: IHumanBendSearchCandidate | string =
    searchHumanBendSearch(
      props,
      (
        chain: motionHumanBendChain.IChain,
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
