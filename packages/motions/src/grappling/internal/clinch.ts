import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieMotionHumanActionName,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClinch,
  IAutoMovieMotionHumanEvaluation,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionManner,
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { humanArmPhraseVisit } from "../../compose/internal/humanArmPhraseVisit";
import { humanArmTargetOrigin } from "../../compose/internal/humanArmTargetOrigin";
import { humanTargetHand } from "../../compose/internal/humanTargetHand";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { motionManner } from "../../compose/internal/motionManner";
import { resolveHumanTrunk } from "../../compose/internal/resolveHumanTrunk";
import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { poseBones } from "../../posture/internal/poseBones";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { planStand } from "../../compose/locomotion/stand";
import { MOTION_CLOCK_START } from "../../compose/internal/MOTION_CLOCK_START";
import { motionClockPhrase } from "../../compose/internal/motionClockPhrase";
import { HUMAN_TIMING_PAUSES } from "../../compose/internal/HUMAN_TIMING_PAUSES";
import { humanTimingAimed } from "../../compose/internal/humanTimingAimed";
import { motionMannerTime } from "../../compose/internal/motionMannerTime";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";

/*
 * Taking a clinch grip on a partner standing within reach and holding it: the
 * two-handed neck tie of Muay Thai (`plum`), or judo's collar and sleeve grip
 * (`collarSleeve`, kumikata).
 *
 * The goals are the partner's regions, read on the partner's displayed body at
 * every second, so the grip follows the partner. In the plum both palms lie on
 * the back of the partner's neck (the `nape`), one each side of it (`SPREAD` of
 * the half shoulder width, provisional); in the collar and sleeve grip the
 * right hand closes on the partner's left collar (`neckLeft`) and the left hand
 * on the partner's right sleeve at the elbow (`elbowRight`), mirrored for a
 * left-handed grip. Each hand reaches its region in the aimed movement time to
 * a 5 cm grip (McIntosh et al. 2018), holds `hold` seconds and lets go. The
 * feet stay planted. Events: the phrase's `ready` (`grip`, both hands closed),
 * `strokeStart`, `stroke`, `strokeEnd`, `relax` (`release`).
 *
 * With `under` the clinch is a throw's entry (tsukuri): the body lowers and
 * moves across the floor through the reach until its fulcrum region stands at
 * the partner's region that lies on it, the contact the throw turns over, and
 * at the height of the partner's centre of mass, so the fulcrum is under the
 * body it turns; the throw itself is the partner's `perturb` under the pull.
 *
 * Not yet: pummelling, underhooks and overhooks, and the turn-in's own footwork
 * (Koshida et al. 2016).
 */
export namespace clinch {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "clinch";

  /*
   * Cancel table: a clinch goes into a knee or lets go at any time.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    knee: [
      {
        window: { start: "ready", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: 0.15,
      },
    ],
    stand: [
      {
        window: { start: 0, end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
  };

  /*
   * How far each plum hand lies from the nape's middle, a share of the
   * partner's half shoulder width (provisional).
   */
  export const SPREAD: number = 0.35;

  /*
   * The partner's region each hand grips and the sideways offset across it, a
   * share of the partner's half shoulder width toward the partner's left.
   * Parameter grip: The grip.
   * Parameter collar: The collar hand.
   * Returns: The region and offset by hand.
   */
  export function regions(
    grip: IAutoMovieMotionHumanClinch.Grip,
    collar: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanClinch.IRegionsResult {
    if (grip === "plum")
      return {
        left: { region: "nape", across: -SPREAD },
        right: { region: "nape", across: SPREAD },
      };
    const neck: IRegionsEntry = {
      region: collar === "right" ? "neckLeft" : "neckRight",
      across: 0,
    };
    const elbow: IRegionsEntry = {
      region: collar === "right" ? "elbowRight" : "elbowLeft",
      across: 0,
    };
    return collar === "right"
      ? { right: neck, left: elbow }
      : { left: neck, right: elbow };
  }

  /*
   * A partner's region on displayed bones, moved across by a share of the half
   * shoulder width toward the partner's left.
   * Parameter body: The partner's body.
   * Parameter bones: The partner's displayed bones.
   * Parameter region: The region.
   * Parameter across: The share across.
   * Returns: The point and outward normal, world.
   */
  export function preparePlace(
    body: IAutoMovieMotionHumanBody,
    region: AutoMovieHumanoidRegion,
    across: number,
  ): (
    bones: ReturnType<IAutoMovieMotionHumanPerformerReader["bones"]>,
  ) => IAutoMovieMotionHumanClinch.IPlaceResult {
    const frame: IAutoMovieHumanoidSurfaces.IFrame =
      body.surfaces.regions[region];
    const index: number = AutoMovieEngineBoneIndex[frame.bone];
    const shift: number = across * body.measure.shoulderHalfWidth;
    return (
      bones: ReturnType<IAutoMovieMotionHumanPerformerReader["bones"]>,
    ): IAutoMovieMotionHumanClinch.IPlaceResult => {
      const placed: ReturnType<
        typeof AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePointNormal
      > = AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePointNormal(
        frame,
        bones[index]!,
      );
      if (across === 0) return placed;
      const left: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(
          bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition,
          bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
        ),
      );
      return {
        point: AutoMovieEngineVector3.add(
          placed.point,
          AutoMovieEngineVector3.scale(left, shift),
        ),
        normal: placed.normal,
      };
    };
  }

  /*
   * Plan a clinch.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the hold is negative.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanClinch.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    HumanPhysics.fixed(
      context.params,
      "the paired contact plan owns both grips and has no independent support correction",
    );
    const body: IAutoMovieMotionHumanBody = context.body;
    const hold: number = context.params.hold ?? 2;
    AutoMovieMotionHumanRefusal.Bound.least("hold", hold, 0, "s");
    const grip: IAutoMovieMotionHumanClinch.Grip =
      context.params.grip ?? "plum";
    const table = regions(grip, context.params.hand ?? "right");
    const partner: IAutoMovieMotionHumanPerformerReader = context.performer(
      context.params.partner,
    );
    const leftBone: AutoMovieHumanoidBone =
      partner.body.surfaces.regions[table.left.region].bone;
    const rightBone: AutoMovieHumanoidBone =
      partner.body.surfaces.regions[table.right.region].bone;
    const requested: AutoMovieHumanoidBone[] = [leftBone, rightBone];
    if (table.left.across !== 0 || table.right.across !== 0) {
      if (leftBone !== "leftUpperArm" && rightBone !== "leftUpperArm")
        requested.push("leftUpperArm");
      if (leftBone !== "rightUpperArm" && rightBone !== "rightUpperArm")
        requested.push("rightUpperArm");
    }
    /*
     * The partner's bones at an action second, read as the partner is shown.
     */
    function partnerAt(
      seconds: number,
    ): ReturnType<IAutoMovieMotionHumanPerformerReader["bones"]> {
      return partner.bones(context.offset + seconds, requested);
    }
    const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
      context,
      context.params.manner,
    );
    const reach: number = humanTimingAimed(
      0.85 * (body.measure.upperArm + body.measure.forearm),
      0.05,
    );
    const clock: IAutoMovieMotionClock = motionMannerTime(
      motionClockPhrase({
        prepare: reach,
        attack: HUMAN_TIMING_PAUSES.brief,
        hold,
        retract: reach,
      }),
      modifiers,
      { holds: ["strokeEnd"] },
    );
    const duration: number = clock.end;
    // The body stands under the clinch, its sway signed in the gripping
    // hand's frame, so a left clinch mirrors a right one (`stand.plan`).
    const base: IAutoMovieMotionHumanActionPlan = planStand(
      { ...context, params: { hold: duration } },
      context.params.hand ?? "right",
    );
    const bones: IAutoMovieResolvedBones = poseBones(body, context.entry.pose, [
      "leftHand",
      "rightHand",
    ]);
    function arm(side: AutoMovieHumanSide) {
      const entry: IRegionsEntry = table[side];
      const bearing: AutoMovieHumanoidBone =
        partner.body.surfaces.regions[entry.region].bone;
      const placeAt: ReturnType<typeof preparePlace> = preparePlace(
        partner.body,
        entry.region,
        entry.across,
      );
      const placeColliders = prepareHumanCollidersPlaced(partner.body, [
        bearing,
      ]);
      return humanArmPhraseVisit({
        body,
        clock,
        side,
        origin: humanArmTargetOrigin(
          body,
          bones,
          {
            origin: context.entry.posture.root,
            yaw: context.entry.posture.yaw,
          },
          side,
          "palm",
        ),
        contact: {
          kind: "grip",
          support: {
            kind: "person",
            subject: context.params.partner,
            region: entry.region,
          },
        },
        target: (
          posture: IAutoMovieMotionHumanPosture,
          seconds: number,
          _projection?: IAutoMovieMotionHumanPosture.Projection,
        ) => {
          const partnerBones = partnerAt(seconds);
          const at = placeAt(partnerBones);
          let closest: IAutoMoviePhysicalShapeNearest.IResult | undefined;
          for (const segment of placeColliders(partnerBones)) {
            for (const shape of segment.shapes) {
              const witness = AutoMovieEnginePhysics.physicalShapeNearest(
                segment.pose,
                shape,
                at.point,
                at.point,
              );
              if (
                AutoMovieEngineVector3.dot(witness.normal, at.normal) > 0 &&
                (closest === undefined || witness.distance < closest.distance)
              )
                closest = witness;
            }
          }
          return humanTargetHand(body, posture, side, closest ?? at, {
            surface: "palm",
            shape: "relaxed",
            ...(grip === "plum" ? {} : { bend: "forward" as const }),
          });
        },
      });
    }
    const under = context.params.under;
    function entryBase(): IAutoMovieMotionHumanActionPlan {
      // The entry (tsukuri): the fulcrum brought under the partner's region,
      // the region the throw turns over it, both read on the placed trunks at
      // the start; the root goes by their difference through the reach, down
      // only (a fulcrum already below the region is not raised) and across
      // the floor, so the fulcrum stands under the body it turns.
      if (under === undefined) return base;
      function preparePoint(
        who: IAutoMovieMotionHumanBody,
        region: AutoMovieHumanoidRegion,
      ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
        const frame: IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion] =
          who.surfaces.regions[region];
        const index: number = AutoMovieEngineBoneIndex[frame.bone];
        return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
          AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePoint(
            frame,
            resolveHumanTrunk(who, posture, undefined, [frame.bone])[index]!,
          );
      }
      // The fulcrum goes across to the region and down to the partner's centre
      // of mass, under it, as the thrower's hips go below the thrown body's
      // in a hip or shoulder throw (Kano, Kodokan Judo, 1986).
      const theirs: IAutoMovieMotionHumanPosture | undefined =
        partner.posture?.(context.offset);
      const gap: IAutoMovieVector3 =
        theirs === undefined
          ? { x: 0, y: 0, z: 0 }
          : AutoMovieEngineVector3.subtract(
              {
                ...preparePoint(partner.body, under.on)(theirs),
                y: AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(
                  partner.body.massModel,
                  resolveHumanTrunk(partner.body, theirs),
                ).y,
              },
              preparePoint(body, under.fulcrum)(context.entry.posture),
            );
      const drop: number = Math.max(0, -gap.y);
      const entry: (t: number) => number = clock.ratio(
        MOTION_CLOCK_START,
        "ready",
      );
      return {
        ...base,
        posture: (
          seconds: number,
          channels?: readonly AutoMovieMotionHumanChannel[],
          projection?: IAutoMovieMotionHumanPosture.Projection,
          evaluation?: IAutoMovieMotionHumanEvaluation,
        ): IAutoMovieMotionHumanPosture => {
          const posture: IAutoMovieMotionHumanPosture = base.posture(
            seconds,
            channels,
            projection,
            evaluation,
          );
          const entered: number = entry(seconds);
          return {
            ...posture,
            root: {
              x: posture.root.x + gap.x * entered,
              y: posture.root.y - drop * entered,
              z: posture.root.z + gap.z * entered,
            },
          };
        },
      };
    }
    const composed: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
      base: entryBase(),
      clock,
      contact: "stroke",
      primitives: [arm("left"), arm("right")],
    });
    return composed;
  }
}

/*
 * The record of `IRegionsEntry`'s site.
 */
type IRegionsEntry = { region: AutoMovieHumanoidRegion; across: number };
