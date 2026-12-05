import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPhrase,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionManner,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { composeMotionHumanAction } from "../phase-clock/composeMotionHumanAction";
import { humanArmPhraseOscillate } from "../arm-motion-phrases/humanArmPhraseOscillate";
import { humanArmPhraseStroke } from "../arm-motion-phrases/humanArmPhraseStroke";
import { humanArmPhraseVisit } from "../arm-motion-phrases/humanArmPhraseVisit";
import { humanBaseUnder } from "../partner-contact/humanBaseUnder";
import { humanTimingSeconds } from "../human-reaction/balance/humanTimingSeconds";
import { humanTimingTransport } from "../partner-contact/humanTimingTransport";
import { motionClockPhrase } from "../staged-motion/partner-sequences/motionClockPhrase";
import { motionHumanHeld } from "../compose/motionHumanHeld";
import { motionManner } from "../phase-clock/motionManner";
import { prepareHumanArmReachAttitude } from "../arm-joint-range/prepareHumanArmReachAttitude";
import { prepareHumanArmTargetOrigin } from "../arm-targeting/prepareHumanArmTargetOrigin";
import { prepareHumanArmTargetPoint } from "../arm-targeting/prepareHumanArmTargetPoint";
import { prepareHumanArmTargetTarget } from "../arm-targeting/prepareHumanArmTargetTarget";
import { prepareHumanHeldPoint } from "../held-prop/prepareHumanHeldPoint";
import { prepareHumanTouchEffectorAxis } from "../touch-placement/prepareHumanTouchEffectorAxis";
import { handToFaceMirrored } from "../face-gestures/handToFaceMirrored";
import { prepareAlignHumanHandSurface } from "../hand-kinematics/prepareAlignHumanHandSurface";
import { prepareHumanHandDirection } from "../hand-kinematics/prepareHumanHandDirection";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import type { IArmPhraseArm } from "./IArmPhraseArm";
import { prepareArmPhraseFacing } from "./prepareArmPhraseFacing";
import { selectArmPhraseHands } from "./selectArmPhraseHands";
import { frameBones as humanHandFrameBones } from "../hand-placement/human-hand/frameBones";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { prepareFacing as humanHandPrepareFacing } from "../hand-placement/human-hand/prepareFacing";

/**
 * Plan the phrase.
 * Parameter context: The action's context.
 * Returns: The plan.
 * When a held prop is named that the hand does not
 * hold at entry or with both hands, when a working point is named without a
 * held prop, or when the held prop has no such point.
 */
export const planArmPhrase = function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanArmPhrase.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanArmPhrase.IParams = context.params;
  const body: IAutoMovieMotionHumanBody = context.body;
  const sides: readonly AutoMovieHumanSide[] = selectArmPhraseHands(
    p,
    context.entry.holds,
  );
  const surface: IAutoMovieMotionHumanHand.Surface = p.surface ?? "palm";
  const shape: IAutoMovieMotionHumanHand.Shape = p.shape ?? "flat";
  const hold: IAutoMovieMotionHumanPosture = context.entry.posture;
  const reach: number =
    body.measure.upperArm + body.measure.forearm + body.measure.hand;
  const mods: IAutoMovieMotionManner.IModifiers = motionManner(
    context,
    p.manner,
  );
  const bones: IAutoMovieResolvedBones = preparePoseBones(
    body,
    sides
      .flatMap((side: AutoMovieHumanSide): AutoMovieHumanoidBone[] => [
        ...humanHandFrameBones(body, side, surface),
      ])
      .filter(
        (
          value: AutoMovieHumanoidBone,
          at: number,
          list: readonly AutoMovieHumanoidBone[],
        ): boolean => list.indexOf(value) === at,
      ),
  )(context.entry.pose);

  // The target where it is at the phrase's start, for one arm: a target
  // written for the right hand reads a self region of a side on the arm's
  // own side.
  function aim(side: AutoMovieHumanSide): IPlanArmsAimed {
    return context.prepareAim(
      p.mirror === true && p.target.kind === "self"
        ? { ...p.target, region: handToFaceMirrored(p.target.region, side) }
        : p.target,
    )(context.offset);
  }

  // Each arm's geometry: its hand's place before and after, an offset in
  // the performer's frame by shares of the arm's length (`out` mirrored by
  // the arm, so two hands at one median target meet there), its place and
  // its turn.
  const arms: IArmPhraseArm[] = sides.map(
    (side: AutoMovieHumanSide): IArmPhraseArm => {
      const origin: IAutoMovieMotionHumanArmTarget.IOrigin =
        prepareHumanArmTargetOrigin(
          body,
          side,
          surface,
        )(bones, { origin: hold.root, yaw: hold.yaw });
      const direction: ReturnType<typeof prepareHumanHandDirection> =
        prepareHumanHandDirection(side);
      const outward: IAutoMovieVector3 = direction("out")(hold.yaw);
      const upward: IAutoMovieVector3 = direction("up")(hold.yaw);
      const forward: IAutoMovieVector3 = direction("forward")(hold.yaw);
      function shift(
        o: IAutoMovieMotionHumanArmPhrase.IOffset | undefined,
      ): IAutoMovieVector3 {
        return o === undefined
          ? { x: 0, y: 0, z: 0 }
          : AutoMovieEngineVector3.scale(
              AutoMovieEngineVector3.add(
                AutoMovieEngineVector3.add(
                  AutoMovieEngineVector3.scale(outward, o.out),
                  AutoMovieEngineVector3.scale(upward, o.up),
                ),
                AutoMovieEngineVector3.scale(forward, o.forward),
              ),
              reach,
            );
      }
      const aimed: IPlanArmsAimed = aim(side);
      const place: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        aimed.point,
        shift(p.offset),
      );
      // A held prop's working point, from the grip socket in the hand's rest
      // axes, with the direction it faces out of the prop.
      const named: IPlanArmsNamed | null =
        p.point === undefined || p.held === undefined
          ? null
          : prepareHumanHeldPoint(motionHumanHeld(context, side, p.held))(
              p.point,
            );
      // The elbow hangs as the entry posture hangs it, the target being read
      // where it is at the phrase's start: one hint for the whole phrase.
      const bend: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareHang(
        body,
        side,
        HANG_OUT,
      )(hold);
      const emit: ReturnType<typeof prepareHumanArmTargetTarget> =
        prepareHumanArmTargetTarget(body, side, surface, shape);
      // The working point's offset from the surface in the hand's rest axes:
      // both offsets are from the wrist joint, the prop's read from the grip
      // socket it rides.
      const gripped: IAutoMovieVector3 | null =
        named === null
          ? null
          : AutoMovieEngineVector3.add(
              humanHandPrepareOffset(body, side, "grip")().point,
              named.point,
            );
      const offset: IAutoMovieVector3 | null =
        gripped === null
          ? null
          : AutoMovieEngineVector3.subtract(
              gripped,
              humanHandPrepareOffset(body, side, surface, shape)().point,
            );
      // The hand's turn: as named; else, for a working point, the point
      // facing into the target (against its normal) with the fingers as near
      // upright as the arm meets at the place, turned about the normal, which
      // the point's aim leaves free (`AutoMovieMotionHumanArmReach`): a fixed
      // upright turn asked the forearm's twist beyond its range for a utensil
      // at the mouth; else the hand's surface against the normal, the fingers
      // up.
      const rotation: IAutoMovieQuaternion =
        p.facing !== undefined
          ? humanHandPrepareFacing(side, p.facing)(hold.yaw)
          : named !== null && offset !== null && gripped !== null
            ? ((): IAutoMovieQuaternion => {
                const aligned: IAutoMovieQuaternion =
                  prepareAlignHumanHandSurface({
                    normal: named.direction,
                    forward: prepareHumanTouchEffectorAxis(side)("fingers"),
                  })({
                    normal: AutoMovieEngineVector3.scale(aimed.normal, -1),
                    forward: { x: 0, y: 1, z: 0 },
                  });
                return prepareHumanArmReachAttitude({
                  body,
                  side,
                  name: "point",
                })({
                  posture: hold,
                  bend,
                  requested: aligned,
                  axis: aimed.normal,
                  // The wrist that puts the working point on the place: the
                  // point's grip-socket offset turned with the hand.
                  wrist: (r: IAutoMovieQuaternion): IAutoMovieVector3 =>
                    AutoMovieEngineVector3.subtract(
                      place,
                      AutoMovieEngineQuaternion.rotateVector(r, gripped),
                    ),
                }).rotation;
              })()
            : prepareArmPhraseFacing(side, hold.yaw)(aimed.normal);
      // The working point's lever from the surface, world metres at the
      // hand's asked rotation.
      const lever: IAutoMovieVector3 =
        offset === null
          ? { x: 0, y: 0, z: 0 }
          : AutoMovieEngineQuaternion.rotateVector(rotation, offset);
      function target(
        point: IAutoMovieVector3,
      ): IAutoMovieMotionHumanArmTarget.ITarget {
        return emit({
          point: AutoMovieEngineVector3.subtract(point, lever),
          rotation,
          bend,
        });
      }
      const start: IAutoMovieVector3 = prepareHumanArmTargetPoint(origin)(hold);

      // A stroke begins at its path's start, `from` away from the place it
      // ends on, so its preparation travels there and its retraction from
      // the place; a visit and an oscillation begin and end on the place.
      const from: IAutoMovieVector3 =
        p.phrase === "stroke" ? shift(p.from) : ZERO;
      const swing: IAutoMovieVector3 = shift(
        p.swing ?? { out: SWING, up: 0, forward: 0 },
      );
      return {
        side,
        origin,
        place,
        from,
        swing,
        target,
        prepare: AutoMovieEngineVector3.distance(
          AutoMovieEngineVector3.subtract(
            AutoMovieEngineVector3.add(place, from),
            lever,
          ),
          start,
        ),
        retract: AutoMovieEngineVector3.distance(
          AutoMovieEngineVector3.subtract(place, lever),
          start,
        ),
      };
    },
  );

  // The phases: travels of the farthest arm's distance to its first goal
  // and back from its last, a beat-long stroke or hold, scaled by the
  // manner's tempo, one clock for both arms so two hands meet together.
  const prepared: number = humanTimingTransport(
    Math.max(...arms.map((a: IArmPhraseArm): number => a.prepare)),
  );
  const retracted: number = humanTimingTransport(
    Math.max(...arms.map((a: IArmPhraseArm): number => a.retract)),
  );
  const beat: number = humanTimingSeconds("beat");
  const cycles: number = p.count ?? 2;
  const path: number = AutoMovieEngineVector3.length(arms[0]!.from);
  const clock: IAutoMovieMotionClock = motionClockPhrase({
    prepare: mods.tempo * prepared,
    attack:
      p.phrase === "oscillate"
        ? mods.tempo * cycles * beat
        : p.phrase === "stroke"
          ? mods.tempo * humanTimingTransport(path)
          : 0,
    hold:
      p.phrase === "visit"
        ? mods.tempo * humanTimingSeconds(p.hold ?? "beat")
        : 0,
    retract: mods.tempo * retracted,
  });
  const primitives: IAutoMovieMotionHumanPrimitive[] = arms.map(
    (a: IArmPhraseArm): IAutoMovieMotionHumanPrimitive => {
      const phrase: IAutoMovieMotionHumanArmPhrase.IPhrase = {
        body,
        clock,
        side: a.side,
        origin: a.origin,
        manner: mods,
      };
      const begin: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        a.place,
        a.from,
      );
      const visited: IAutoMovieMotionHumanArmTarget.ITarget = a.target(
        a.place,
      );
      const along: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
        AutoMovieEngineVector3.prepareLerp(begin, a.place);
      const primitive: IAutoMovieMotionHumanPrimitive =
        p.phrase === "visit"
          ? humanArmPhraseVisit({
              ...phrase,
              target: (): IAutoMovieMotionHumanArmTarget.ITarget => visited,
            })
          : p.phrase === "stroke"
            ? humanArmPhraseStroke({
                ...phrase,
                path: (
                  _posture: IAutoMovieMotionHumanPosture,
                  _t: number,
                  ratio: number,
                ): IAutoMovieMotionHumanArmTarget.ITarget =>
                  a.target(along(ratio)),
              })
            : humanArmPhraseOscillate({
                ...phrase,
                cycles,
                pose: (
                  _posture: IAutoMovieMotionHumanPosture,
                  _t: number,
                  swing: number,
                ): IAutoMovieMotionHumanArmTarget.ITarget =>
                  a.target(
                    AutoMovieEngineVector3.addScaled(a.place, a.swing, swing),
                  ),
              });

      // Targets are fixed above; the move reads root and preserves its
      // own arm joints and digit goals, so no other channel is an input.
      return {
        ...primitive,
        reads: ["root", `${a.side}Arm`, `${a.side}Hand`],
      };
    },
  );
  const side: AutoMovieHumanSide = sides[0]!;
  const use: IAutoMovieMotionHumanEntryState["uses"][AutoMovieHumanSide] =
    context.entry.uses[side];
  const composed: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base: humanBaseUnder(context, clock.end),
    clock,
    primitives,
    contact: "stroke",
  });
  if (p.held === undefined) return composed;

  // A held prop: the hand's grip on it over the whole phrase takes the
  // hand over without letting the prop go, and the hold carries it on.
  const grip: IAutoMovieMotionHumanContactWindow = {
    part: side === "left" ? "leftHand" : "rightHand",
    kind: "grip",
    start: 0,
    end: 1,
    support: { kind: "prop", subject: p.held },
  };
  return {
    ...composed,
    contacts: [...composed.contacts, grip],
    // The same grip is kept, with the use it was chosen for.
    holds: [
      ...(composed.holds ?? []),
      {
        side,
        prop: p.held,
        start: 1,
        ...(use === undefined ? {} : { use }),
      },
    ],
  };
};

/**
 * The record of `IPlanArmsNamed`'s site.
 */
type IPlanArmsNamed = {
  point: IAutoMovieVector3;
  direction: IAutoMovieVector3;
};

/**
 * The record of `IPlanArmsAimed`'s site.
 */
type IPlanArmsAimed = { point: IAutoMovieVector3; normal: IAutoMovieVector3 };

/**
 * An oscillation's swing when none is given, a share of the arm's length to
 * each side (provisional: a wave's sweep, read from no measured source).
 */
const SWING: number = 0.1;

/**
 * The outward share of the upper arm the elbow's hanging hint is widened by
 * (provisional: a tenth, enough to keep the elbow off the flank, read from no
 * measured source).
 */
const HANG_OUT: number = 0.1;

/**
 * No offset.
 */
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
