import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEffort,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanGestureStroke,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTargetGrid,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanVariationPlace,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { HumanEffort } from "../../everyday/internal/HumanEffort";
import { gestureAdmit } from "../../internal/human-gesture/gestureAdmit";
import type { IAdmittedGesture } from "../../internal/human-gesture/IAdmittedGesture";
import { gestureHands } from "../../everyday/internal/gestureHands";
import { gestureJoints } from "../../everyday/internal/gestureJoints";
import { gesturePlanned } from "../../internal/human-gesture/gesturePlanned";
import type { IGesturePlanningScope } from "../../internal/human-gesture/IGesturePlanningScope";
import type { IMovingGestureArm } from "../../internal/human-gesture/IMovingGestureArm";
import type { IPreparedGesturePlan } from "../../internal/human-gesture/IPreparedGesturePlan";
import type { IGestureStrokeBend } from "../../internal/human-gesture/IGestureStrokeBend";
import type { IGestureStrokeInput } from "../../internal/human-gesture/IGestureStrokeInput";
import { prepareGestureBend } from "../../internal/human-gesture/prepareGestureBend";
import { prepareGestureHand } from "../../internal/human-gesture/prepareGestureHand";
import { gestureStrokeTables } from "../../internal/human-gesture/gestureStrokeTables";
import { namedPlace } from "../../internal/human-gesture/namedPlace";
import { prepareChinLiftTrack } from "../../internal/human-expression/prepareChinLiftTrack";
import { prepareGestureTransport } from "../../internal/human-gesture/prepareGestureTransport";
import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { humanHandEmblem } from "../../internal/hand-kinematics/humanHandEmblem";
import { prepareHumanHandDigit } from "../../internal/hand-kinematics/prepareHumanHandDigit";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { prepareStand } from "../locomotion/prepareStand";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { humanBaseUnder } from "../../internal/partner-contact/humanBaseUnder";
import { humanTimingSeconds } from "../../internal/human-reaction/balance/humanTimingSeconds";
import { humanTimingTransport } from "../../internal/partner-contact/humanTimingTransport";
import { motionHumanChannel } from "../../internal/action-channels/motionHumanChannel";
import { motionHumanVariation } from "../../internal/seeded-variation/motionHumanVariation";
import { motionManner } from "./motionManner";
import { prepareHumanArmAnglesAngles } from "../../internal/arm-placement/prepareHumanArmAnglesAngles";
import { prepareHumanVariationDuration } from "../../internal/seeded-variation/prepareHumanVariationDuration";
import { preparePlaceHumanTargetGrid } from "../../internal/target-grid/preparePlaceHumanTargetGrid";
import { prepareVaryHumanVariationPlace } from "../../internal/seeded-variation/prepareVaryHumanVariationPlace";

/*
 * A communicative gesture while standing: the hand, head or trunk moves through
 * Kendon's phases (Kendon 1980; McNeill 1992, Hand and Mind): preparation from
 * rest to the stroke's start, the stroke that carries the meaning, an optional
 * post-stroke hold, and retraction to rest.
 *
 * The feet stay planted and the body stands as the stand law places it;
 * performed over a carrier (a walk, a seat, a ride) the body is the carrier's,
 * instant by instant, and the gesture takes only the parts it moves. Each
 * moving hand is an effector goal (gestureStroke), solved by inverse
 * kinematics with a natural elbow hint widened by the gesture and the Effort;
 * the moving arms are planned over the whole gesture as one trajectory
 * (`gestureHands.planned`): from what the entry left to the stroke's goals in
 * the preparation, on them through the stroke, and back to the relaxed hanging
 * arm's in the retraction, while the fingers take the gesture's shape and leave
 * it on the same share. Head, shoulder and trunk gestures add their joint
 * angles under an envelope that rises in the preparation and falls in the
 * retraction; a bow pitches the whole trunk about the hips by its depth (15, 30
 * or 45 degrees are the conventional light, ordinary and deep bows) while the
 * hips move back to keep the body balanced over the feet
 * (`HumanBalance.shift`).
 *
 * Transport time is the free-space time of the distance moved
 * (`humanTimingTransport`), and at least the time each moving
 * arm's arc takes within the audit's travel bound (`gestureHands.reaching`),
 * 0.3 s for head and shoulder gestures (no source found), and for a bow its
 * depth at the measured rates of standing bows, down in 1.21 s and up in 1.38 s
 * for 60 degrees, held 0.95 s at the deepest (Kawabata et al. 2009, ISBS 27).
 * The Effort's tempo scales every phase, its extent the gesture's size and its
 * elbow term the arm's width (HumanEffort).
 *
 * The plan names the hands it moves (`hands`), so a gesture with a hand that
 * holds a prop is refused, naming the free hand.
 *
 * Events: `prepare`, `strokeStart`, `strokeEnd`, `retract`. A gesture may be
 * cut into another during its retraction, making a gesture unit, and into
 * standing or moving before its stroke or after it; its stroke is never cut,
 * since a cut stroke loses the gesture's meaning.
 *
 * Pace and skill. The stroke's instants are the gesture's cues and the anchors
 * partners and cuts sync to, so no skill term retimes them: the preparation
 * is the hand's own transport time and the stroke its rhythm's. Pace reaches
 * the moving phases through Effort `time`. Sequencing skill changes the free
 * lateral swing of a wave. This applies the common distal-freezing range
 * without changing the stroke clock or the hand's place at either boundary.
 * `manner.variation` controls additional scatter across repeats.
 */
export namespace HumanGestureStroke {
  /*
   * The wave's elbow and wrist travel limit outside the stroke, m/s.
   */
  export const WAVE_TRANSPORT_SPEED: number = 2.5;

  /*
   * How fast a bow goes down, degrees a second: the same bows reached their 60
   * degree mean depth in 1.21 +- 0.41 s (Kawabata et al. 2009, Table 2).
   */
  export const BOW_DOWN: number = 60 / 1.21;

  /*
   * How fast a bow comes back up, degrees a second: the same bows rose in 1.38
   * +- 0.32 s (Kawabata et al. 2009, Table 2).
   */
  export const BOW_UP: number = 60 / 1.38;

  /*
   * The preparation and retraction of a head, shoulder or trunk gesture,
   * seconds (provisional: no source found).
   */
  export const JOINT_TRANSPORT: number = 0.3;

  /*
   * Plan a gesture: the phase times from the hands' transport, the stroke's
   * rhythm and the Effort, a bow's balance shift, and postures that move the
   * hands, head and trunk through preparation, stroke, hold and retraction.
   * Parameter context: The action's context.
   * Returns: The plan.
   * On a missing pointing target, a count that is not a
   * positive whole number, a negative hold, or a bow outside (0,
   * `DEEPEST_BOW`] degrees.
   */
  export function prepareStroke(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGesture.IParams>,
  ): IStroke {
    const p: IAutoMovieMotionHumanGesture.IParams = context.params;
    const carriedChinLift: boolean =
      p.kind === "chinLift" && context.carrier !== undefined;
    const body: IAutoMovieMotionHumanBody = context.body;
    const mods: IAutoMovieMotionHumanEffort.IModifiers = HumanEffort.modifiers(
      p.effort,
    );
    const rhythm: (typeof gestureStrokeTables.RHYTHM)[IAutoMovieMotionHumanGestureStroke.Kind] =
      gestureStrokeTables.RHYTHM[p.kind];
    const { cycles, hold, depth, sides }: IAdmittedGesture = gestureAdmit(
      p,
      rhythm,
    );
    // Only the wave's free oscillation spends this gain. Its starting place,
    // contact-free stroke duration and ending place are unchanged.
    const frozen: IAutoMovieMotionHumanVariation.IQuantified | undefined =
      p.kind === "wave"
        ? AutoMovieMotionHumanVariation.quantity(context, {
            range: AutoMovieMotionHumanVariation.MECHANISMS.freezing,
          })
        : undefined;
    const extent: number = mods.extent * (1 - (frozen?.value ?? 0));
    const aimed: ReturnType<typeof context.prepareAim> | undefined =
      p.target === undefined ? undefined : context.prepareAim(p.target);
    function target(t: number): IAutoMovieVector3 | undefined {
      return aimed === undefined ? undefined : aimed(context.offset + t).point;
    }
    // This repeat's variation. The arrival its place offset is read from is set
    // once the named place's transport is known (`prepareInput`), so the places
    // are as named until then.
    const source: IAutoMovieMotionHumanVariation.ISource | undefined =
      motionHumanVariation(context, p.manner);
    // A moving hand's stroke input at a second, for the arrival the place
    // offset is read from (absent: the places as named).
    function prepareInput(
      travel: IAutoMovieMotionHumanVariationPlace.ITravel | undefined,
    ): IGesturePlanningScope["input"] {
      // Each affected kind names one place per hand. Its seed and arrival
      // geometry are fixed before any posture is sampled, so the hand's varied
      // place is computed once, on the record of that named place, which the
      // stroke reads first and keeps for the whole stroke.
      const place: IAutoMovieMotionHumanTargetGrid.Place | undefined =
        namedPlace(p.kind);
      // Only a hand that moves has one.
      function varyOf(
        side: AutoMovieHumanSide,
      ): IAutoMovieMotionHumanTarget.IDefault | undefined {
        return source === undefined ||
          travel === undefined ||
          place === undefined ||
          !sides.some((one: AutoMovieHumanSide): boolean => one === side)
          ? undefined
          : prepareVaryHumanVariationPlace(
              source,
              "place",
              body,
              side,
            )(preparePlaceHumanTargetGrid(body, side)(place), travel);
      }
      const variedLeft: IAutoMovieMotionHumanTarget.IDefault | undefined =
        varyOf("left");
      const variedRight: IAutoMovieMotionHumanTarget.IDefault | undefined =
        varyOf("right");
      return (
        base: IAutoMovieMotionHumanPosture,
        t: number,
        side: AutoMovieHumanSide,
      ): IGestureStrokeInput => {
        const point: IAutoMovieVector3 | undefined = target(t);
        const varied: IAutoMovieMotionHumanTarget.IDefault | undefined =
          side === "left" ? variedLeft : variedRight;
        return {
          body,
          base,
          side,
          region: p.region ?? "forehead",
          extent,
          ...(bent === undefined ? {} : { bend: bent }),
          ...(point === undefined ? {} : { target: point }),
          ...(varied === undefined
            ? {}
            : { vary: (): IAutoMovieMotionHumanTarget.IDefault => varied }),
        };
      };
    }

    // The body under the gesture: the carrier's when the gesture is an
    // overlay, otherwise the stand law's. Each hand starts where the entry
    // left it and rests where that body's arm hangs.
    // A one-handed gesture's stand sways in that hand's frame, so a left
    // gesture mirrors a right one.
    // A body not standing on its feet at the entry (seated, kneeling) keeps
    // the base it was entered in: the stand law would stand it up.
    const standing: boolean =
      context.entry.base.kind === "standing" &&
      context.entry.supports.length > 0 &&
      context.entry.supports.every(
        (
          s: IAutoMovieMotionHumanActionContext["entry"]["supports"][number],
        ): boolean => s.part.endsWith("Foot") && s.kind !== "seat",
      );
    const probeEnd: number | undefined = carriedChinLift
      ? undefined
      : AutoMovieMotionHumanPhases.sequence(context, {
          phases: [{ name: "probe", length: 1, fixed: true }],
        }).end;
    const stand: ReturnType<typeof prepareStand> | undefined =
      context.carrier === undefined && standing
        ? prepareStand({ ...context, params: {} }, sides[0])
        : undefined;
    function under(end: number): IAutoMovieMotionHumanActionPlan {
      return stand === undefined ? humanBaseUnder(context, end) : stand(end);
    }
    const at0: IAutoMovieMotionHumanPosture =
      probeEnd === undefined
        ? context.entry.posture
        : under(probeEnd).posture(0);
    // The bend of the trunk the gesture is entered on, read once: the places
    // of the air ride it (`gestureStroke.bend`).
    const bent: IGestureStrokeBend | undefined =
      sides.length === 0
        ? undefined
        : prepareGestureBend(
            body,
            p.kind === "stopPalm" ? body.upright.joints : undefined,
          )(at0);
    const restPose: IAutoMoviePose | undefined =
      sides.length === 0
        ? undefined
        : prepareResolveHumanPosture(body)(at0).pose;
    // The stroke inputs before the place offsets know their arrival.
    const named: IGesturePlanningScope["input"] = prepareInput(undefined);
    // Each moving hand, in the hands' order: its arm at the entry and at rest,
    // its stroke for the kind, the cycles and the body, its writer and shape.
    const moving: IMovingGestureArm[] = sides.map(
      (side: AutoMovieHumanSide): IMovingGestureArm => {
        // The aimed digit's own direction in the hand's frame, read once.
        const digit: IAutoMovieVector3 | undefined =
          p.aim !== undefined && p.shape !== undefined
            ? prepareHumanHandDigit(
                body,
                side,
                p.aim.digit === "thumb" ? "Thumb" : "Index",
              )(humanHandEmblem(side, p.shape))
            : undefined;
        const stroke: ReturnType<typeof prepareGestureHand> =
          prepareGestureHand(p.kind, body, side, cycles);
        const first: IAutoMovieMotionHumanGestureStroke.IHand = stroke(
          0,
          named(at0, 0, side),
        );
        const angles: ReturnType<typeof prepareHumanArmAnglesAngles> =
          prepareHumanArmAnglesAngles(side);
        return {
          side,
          begin: angles(context.entry.pose),
          rest: angles(restPose!),
          stroke,
          hand: gestureHands.prepare(body, side, p, digit, mods.elbow, first),
          shape: first.shape,
        };
      },
    );
    // The farthest a hand travels from the entry to its stroke's start.
    const measure: ReturnType<typeof prepareGestureTransport> =
      prepareGestureTransport(body, context.entry.pose, sides);
    function span(input: IGesturePlanningScope["input"]): number {
      // The measure asks the stroke of a hand by its side, in the hands' order.
      return measure(
        (side: AutoMovieHumanSide): IAutoMovieMotionHumanGestureStroke.IHand =>
          (side === moving[0]!.side ? moving[0]! : moving[1]!).stroke(
            0,
            input(at0, 0, side),
          ),
      );
    }

    // The Effort's tempo, slowed by the action's own time scale where it is
    // replanned to take the time its motion needs (`motionManner`).
    const T: number = mods.tempo * motionManner(context, undefined).tempo;
    const distance: number = span(named);
    const travel: IAutoMovieMotionHumanVariationPlace.ITravel | undefined =
      source !== undefined && distance > 0
        ? {
            distance,
            duration: T * humanTimingTransport(distance),
          }
        : undefined;
    const input: IGesturePlanningScope["input"] =
      travel === undefined ? named : prepareInput(travel);
    const transport: number = travel === undefined ? distance : span(input);
    // The retraction keeps the named length; only the preparation varies, so
    // the stroke's start moves and the stroke's own length does not.
    const timed: number =
      T *
      (p.kind === "bow"
        ? depth / BOW_DOWN
        : sides.length === 0
          ? JOINT_TRANSPORT
          : humanTimingTransport(transport));

    // Each transport lasts at least what its arms need to keep within the
    // audit's travel bound (`gestureHands.reaching`), from the entry to the
    // stroke's start and from its end to rest.
    const tempo: number = context.tempo ?? 1;
    function arcs(u: number, from: "begin" | "rest"): number {
      return (
        tempo *
        Math.max(
          0,
          ...moving.map(
            (one: IMovingGestureArm): number =>
              gestureHands.prepareReaching(
                body,
                one.side,
                one[from],
                one.hand,
                p.kind === "wave" ? WAVE_TRANSPORT_SPEED : undefined,
              )(at0, one.stroke(u, input(at0, 0, one.side))),
          ),
        )
      );
    }
    // A bow comes up slower than it goes down (Kawabata et al. 2009).
    const back: number = p.kind === "bow" ? (timed * BOW_DOWN) / BOW_UP : timed;
    const retract: number = Math.max(back, arcs(1, "rest"));
    const prepare: number = Math.max(
      prepareHumanVariationDuration(source, "prepare")(timed),
      arcs(0, "begin"),
    );
    const stroke: number = T * cycles * humanTimingSeconds(rhythm.period);
    const natural: IAutoMovieMotionHumanPhases<IAutoMovieMotionHumanGesture.Instant> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "prepare", length: prepare, fixed: true },
          { name: "strokeStart", length: stroke, fixed: true },
          { name: "strokeEnd", length: hold, fixed: true },
          { name: "retract", length: retract, fixed: true },
        ],
      });
    function bind(
      phases: IAutoMovieMotionHumanPhases<IAutoMovieMotionHumanGesture.Instant>,
    ): IBound {
      const events: IAutoMovieMotionEvent[] = phases.events().filter(
        (event: IAutoMovieMotionEvent): boolean =>
          event.name !== "start" && event.name !== "end",
      );
      const window: IAutoMovieMotionHumanBalance.Window = HumanPhysics.prepare(
        p,
        p.kind === "bow" ? { balance: { by: "hips" } } : {},
        context.offset,
        { end: phases.end, events },
        context.time,
      );
      if (window !== null && p.kind !== "bow")
        HumanPhysics.unsupported(
          window.by,
          "only the bow gesture moves the hips under an inclined trunk",
        );
      // The carrier already supplies the posture the head track lies over.
      if (carriedChinLift) {
        const head: IAutoMovieMotionHumanPreparedJoint | undefined =
          prepareChinLiftTrack(phases, mods.extent);
        if (head !== undefined)
          return {
            part: prepareHumanPart({ tracks: [head], events }),
            ...HumanPhysics.declared(p, window),
          };
      }
      const base: IAutoMovieMotionHumanActionPlan = under(phases.end);

      const direct: readonly AutoMovieHumanoidBone[] = Object.keys(
        gestureJoints.prepareAt(p.kind, cycles, 1)(0, 1),
      ) as AutoMovieHumanoidBone[];
      const claimed: AutoMovieMotionHumanChannel[] = direct.map(
        motionHumanChannel,
      );
      for (const side of sides) {
        if (!claimed.includes(`${side}Arm`)) claimed.push(`${side}Arm`);
        if (!claimed.includes(`${side}Hand`)) claimed.push(`${side}Hand`);
      }
      if (p.kind === "bow") {
        if (!claimed.includes("root")) claimed.push("root");
        if (!claimed.includes("trunk")) claimed.push("trunk");
      }

      return gesturePlanned({
        context,
        p,
        body,
        mods,
        cycles,
        depth,
        sides,
        at0,
        moving,
        input,
        phases,
        events,
        variations: frozen === undefined ? [] : [frozen.use],
        window,
        base,
        direct,
        claimed,
      });
    }
    return { natural, bind };
  }

  /** The measured phase lengths and the stroke held for a selected clock. */
  export interface IStroke {
    natural: IAutoMovieMotionHumanPhases<IAutoMovieMotionHumanGesture.Instant>;
    bind(
      phases: IAutoMovieMotionHumanPhases<IAutoMovieMotionHumanGesture.Instant>,
    ): IBound;
  }
}

/* A bound stroke returned directly or through its existing posture planner. */
type IBound = IAutoMovieMotionHumanGesture.IBoundStroke | IPreparedGesturePlan;
