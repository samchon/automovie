import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBallet,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDanceBeats,
  IAutoMovieMotionHumanDanceTrajectory,
  IAutoMovieMotionHumanDanceFootKey,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { ExerciseKey } from "./ExerciseKey";
import { danceGrooveEnvelope } from "./danceGrooveEnvelope";
import { balletPositions } from "./balletPositions";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { HUMAN_POSTURE_KNEE } from "../../posture/internal/HUMAN_POSTURE_KNEE";
import { humanFrameForward } from "../../posture/internal/humanFrameForward";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { prepareHumanFrameLocal } from "../../posture/internal/prepareHumanFrameLocal";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";

/*
 * A pirouette from fourth. The dancer takes fourth in plié by the first beat,
 * the supporting foot in front and the working foot behind, and holds the plié
 * on both feet over the next beat; over `RISE` of a beat the supporting foot
 * rises onto its ball (`balletPositions.RELEVE`), the hips come over that ball,
 * and the working foot draws up to retiré, its toes before the supporting knee.
 * The body then turns about the supporting ball, one beat a turn, on
 * minimum-jerk progress: away from the supporting leg en dehors, toward it en
 * dedans. The working foot closes back into fourth behind as the supporting
 * heel lowers into plié, and the legs straighten over the next beat, as far as
 * both reach their feet in fourth.
 *
 * The supporting foot pivots about its ball throughout, so it does not slide;
 * the retiré foot turns with the body (Laws, Physics and the Art of Dance,
 * 2002, for the support over the ball).
 */
export namespace balletPirouette {
  /*
   * The rise to demi-pointe and the landing, a share of a beat (provisional).
   */
  export const RISE: number = 0.4;

  /*
   * The retiré's turnout, degrees: the side of the heading the knee bends
   * toward (provisional).
   */
  export const TURNOUT: number = 45;

  /*
   * The retiré's pointed foot, degrees of plantar flexion (provisional).
   */
  export const POINT: number = 45;

  /*
   * How far before the standing knee the retiré's toe rests, a share of the
   * stature (provisional).
   */
  export const TOUCH: number = 0.06;

  /*
   * The trajectory of a pirouette.
   * Parameter context: The action's context.
   * Parameter beats: The beat clock.
   * Parameter turnout: Each foot's turn out, degrees.
   * Returns: The trajectory.
   */
  export function trajectory(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallet.IParams>,
    beats: IAutoMovieMotionHumanDanceBeats,
    turnout: number,
  ): IAutoMovieMotionHumanDanceTrajectory {
    const p: IAutoMovieMotionHumanBallet.IParams = context.params;
    const body: IAutoMovieMotionHumanBody = context.body;
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const working: AutoMovieHumanSide = p.side ?? "right";
    const supporting: AutoMovieHumanSide =
      working === "left" ? "right" : "left";
    const turns: number = p.turns ?? 1;
    const fourth: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanFoot.IPlacement
    > = balletPositions.feet(context, 4, turnout, supporting);

    // The instants: in fourth by the first beat, risen, turned, landed, up.
    // The feet open into fourth as the plie deepens, by the first beat (the
    // working foot behind reaches the floor only on bent knees); then both
    // bear through the plie held over the beat that follows and push off it
    // together, the working foot in fourth for the whole held plie, never a
    // touch (Laws 1984, The Physics of Dance, ch. 3: the pirouette's
    // preparation from fourth).
    const set: number = danceGrooveEnvelope.setupEnd(beats);
    const prepared: number = set + beats.period;
    const risen: number = prepared + RISE * beats.period;
    const turned: number = risen + turns * beats.period;
    const landed: number = turned + RISE * beats.period;
    const end: number = landed + beats.period;

    // En dehors turns toward the working side: to the right, a falling yaw,
    // for a right working leg.
    const away: number = working === "right" ? -1 : 1;
    const sense: number =
      (p.direction ?? "enDehors") === "enDehors" ? away : -away;
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    function yaw(t: number): number {
      return (
        entry.yaw +
        sense * 360 * turns * share(clamp((t - risen) / (turned - risen)))
      );
    }
    function lift(t: number): number {
      return t < prepared
        ? 0
        : t < risen
          ? share((t - prepared) / (risen - prepared))
          : t < turned
            ? 1
            : 1 - share(clamp((t - turned) / (landed - turned)));
    }
    const raise: ReturnType<typeof balletPositions.prepareRisen> =
      balletPositions.prepareRisen(body, supporting, fourth[supporting]);
    function support(t: number): IAutoMovieMotionHumanFoot.IPlacement {
      return raise(lift(t), yaw(t) - entry.yaw);
    }

    const standing: IAutoMovieVector3 = balletPositions.hips(body, entry);
    const depth: number = balletPositions.drop(body);
    const middle: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      fourth.left.ankle,
      fourth.right.ankle,
    )(0.5);
    const entered: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      context.entry.feet.left.ankle,
      context.entry.feet.right.ankle,
    )(0.5);
    const ball: IAutoMovieVector3 = prepareHumanFootPoint(
      body,
      supporting,
      "ball",
    )()(fourth[supporting]);
    const rise: number = support(risen).ankle.y - fourth[supporting].ankle.y;
    const over: IAutoMovieVector3 = {
      x: ball.x,
      y: standing.y + rise,
      z: ball.z,
    };
    function plie(ratio: number): IAutoMovieVector3 {
      return {
        x: standing.x + (middle.x - entered.x) * ratio,
        y: standing.y - depth * ratio,
        z: standing.z + (middle.z - entered.z) * ratio,
      };
    }
    const deep: IAutoMovieVector3 = plie(1);
    // The legs straighten out of the closing plié only as far as both reach
    // their feet in fourth, which stand further apart than the entry's: each
    // hip joint over the plié's place at the end's heading stands no higher
    // over its ankle than the leg reaches at a planted knee's least flexion
    // (`HUMAN_POSTURE_KNEE`).
    const reach: number = Math.sqrt(
      body.measure.thigh ** 2 +
        body.measure.shank ** 2 +
        2 *
          body.measure.thigh *
          body.measure.shank *
          Math.cos((HUMAN_POSTURE_KNEE * Math.PI) / 180),
    );
    const atEnd: ReturnType<typeof prepareHumanFramePoint> =
      prepareHumanFramePoint({ origin: { x: 0, y: 0, z: 0 }, yaw: yaw(end) });
    const top: number = Math.min(
      standing.y,
      ...(["left", "right"] as const).map(
        (side: AutoMovieHumanSide): number => {
          const offset: IAutoMovieVector3 = atEnd(
            AutoMovieEngineVector3.subtract(
              body.rest[
                AutoMovieEngineBoneIndex[
                  side === "left" ? "leftUpperLeg" : "rightUpperLeg"
                ]
              ]!,
              body.rest[AutoMovieEngineBoneIndex.hips]!,
            ),
          );
          const ankle: IAutoMovieVector3 = fourth[side].ankle;
          const across: number = Math.hypot(
            deep.x + offset.x - ankle.x,
            deep.z + offset.z - ankle.z,
          );
          return (
            ankle.y +
            Math.sqrt(Math.max(0, reach * reach - across * across)) -
            offset.y
          );
        },
      ),
    );
    const low: number = standing.y - depth;
    const toOver: (ratio: number) => IAutoMovieVector3 =
      AutoMovieEngineVector3.prepareLerp(deep, over);
    const toDeep: (ratio: number) => IAutoMovieVector3 =
      AutoMovieEngineVector3.prepareLerp(over, deep);
    function hips(t: number): IAutoMovieVector3 {
      if (t <= set) return plie(share(t / set));
      if (t <= prepared) return { ...deep };
      if (t <= risen) return toOver(lift(t));
      if (t <= turned) return over;
      if (t <= landed) return toDeep(1 - lift(t));
      const up: number = share(clamp((t - landed) / (end - landed)));
      return { ...deep, y: low + (Math.max(low, top) - low) * up };
    }

    // The retiré is a configuration of the working leg, not a foot pose:
    // fitted once, on the risen stance, so the pointed toe lands on a point
    // `TOUCH` of the stature before the standing knee (the knee as the rig
    // fits the risen supporting leg). The foot that configuration places is
    // the gesture's, carried with the hips through the turn, so the leg can
    // always reach it.
    const rest: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
    const leg: AutoMovieHumanoidBone =
      working === "left" ? "leftUpperLeg" : "rightUpperLeg";
    const foot: AutoMovieHumanoidBone =
      working === "left" ? "leftFoot" : "rightFoot";
    const shin: AutoMovieHumanoidBone =
      supporting === "left" ? "leftLowerLeg" : "rightLowerLeg";
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    const kneeBones: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      [shin],
    );
    const hipBones: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      [leg],
    );
    const footBones: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      [foot],
    );
    const bendOf: ReturnType<typeof AutoMovieMotionHumanBend.prepareKnee> =
      AutoMovieMotionHumanBend.prepareKnee(body, supporting);
    const toePoint: ReturnType<ReturnType<typeof prepareHumanFootPoint>> =
      prepareHumanFootPoint(body, working, "toe")();
    const toeOffset: IAutoMovieVector3 = prepareHumanFootOffset(
      body,
      working,
      "toe",
    )();
    const turnAbout: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
    const shaped: IAutoMovieMotionHumanFoot.IPlacement =
      ((): IAutoMovieMotionHumanFoot.IPlacement => {
        const heading: number = yaw(risen);
        const frame: IAutoMovieMotionHumanFrame = {
          origin: hips(risen),
          yaw: heading,
        };
        const root: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          frame.origin,
          prepareHumanFramePoint({
            origin: { x: 0, y: 0, z: 0 },
            yaw: heading,
          })(rest),
        );
        const pointed: IAutoMovieMotionHumanPosture = {
          ...entry,
          root,
          yaw: heading,
          limbs: {},
          joints: { ...entry.joints, [foot]: [-POINT, 0, 0] },
        };
        // The supporting knee as the rig fits the risen supporting leg, bent
        // over its foot as the leg row bends it (`AutoMovieMotionHumanBend.knee`
        // at the foot's own heading), so the point before it is before the
        // knee shown.
        const risenFoot: IAutoMovieMotionHumanFoot.IPlacement = support(risen);
        const knee: IAutoMovieVector3 = kneeBones(
          resolve({
            ...pointed,
            limbs: {
              [`${supporting}Leg`]: {
                point: risenFoot.ankle,
                rotation: risenFoot.rotation,
                bend: bendOf(pointed, humanFootHeading(risenFoot.rotation)),
              },
            },
          }).pose,
        )[AutoMovieEngineBoneIndex[shin]]!.worldPosition;
        const target: IAutoMovieVector3 = prepareHumanFramePoint({
          origin: knee,
          yaw: heading,
        })({ x: 0, y: 0, z: TOUCH * body.measure.stature });
        // The working leg is the rig's own analytic two-bone fit of an ankle
        // goal, the knee bent toward the turned-out side (`TURNOUT` from the
        // heading) and the foot pointed by `POINT`, so the pointed toe lands
        // on the point before the knee, not on the nearest of a grid of
        // configurations.
        const hip: IAutoMovieVector3 = hipBones(resolve(pointed).pose)[
          AutoMovieEngineBoneIndex[leg]
        ]!.worldPosition;
        const pole: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
          hip,
          humanFrameForward(
            heading + (working === "right" ? -TURNOUT : TURNOUT),
          ),
          body.measure.thigh,
        );
        function fitted(
          goal: IAutoMovieHumanLimbGoal,
        ): IAutoMovieMotionHumanFoot.IPlacement {
          const posed: IAutoMovieResolvedBone = footBones(
            resolve({
              ...pointed,
              limbs: { [`${working}Leg`]: goal },
            }).pose,
          )[AutoMovieEngineBoneIndex[foot]]!;
          return { ankle: posed.worldPosition, rotation: posed.worldRotation };
        }
        // The pointed foot as the fit turns it with the ankle on the point,
        // then the ankle moved by that foot's toe offset with the foot's turn
        // held, so the toe itself lands on the point.
        const first: IAutoMovieMotionHumanFoot.IPlacement = fitted({
          point: target,
          bend: pole,
        });
        const best: IAutoMovieMotionHumanFoot.IPlacement = fitted({
          point: AutoMovieEngineVector3.subtract(
            target,
            AutoMovieEngineVector3.subtract(
              toePoint(first),
              first.ankle,
            ),
          ),
          rotation: first.rotation,
          // Where the ankle's range keeps the turn from being met, the foot
          // turns about its toe, which stays on the point.
          contact: toeOffset,
          bend: pole,
        }); // Held in the hips' frame on the risen stance.
        return {
          ankle: prepareHumanFrameLocal(frame)(best.ankle),
          rotation: AutoMovieEngineQuaternion.multiply(
            turnAbout(-heading),
            best.rotation,
          ),
        };
      })();
    function retire(t: number): IAutoMovieMotionHumanFoot.IPlacement {
      const heading: number = yaw(t);
      return {
        ankle: prepareHumanFramePoint({ origin: hips(t), yaw: heading })(
          shaped.ankle,
        ),
        rotation: AutoMovieEngineQuaternion.multiply(
          turnAbout(heading),
          shaped.rotation,
        ),
      };
    }
    const arms: IAutoMovieMotionHumanPosture["joints"] = ExerciseKey.prepareFrom(
      body,
    )({}, { shoulder: 60, raise: 15, elbow: 50 }).joints;
    const clearance: number = 0.03 * body.measure.stature;
    function stood(
      side: AutoMovieHumanSide,
      leave: number,
    ): IAutoMovieMotionHumanDanceFootKey {
      return {
        time: 0,
        leave,
        place: {
          ankle: context.entry.feet[side].ankle,
          rotation: context.entry.feet[side].rotation,
        },
        bears: true,
        clearance: 0,
      };
    }
    const supportingKeys: IAutoMovieMotionHumanDanceFootKey[] = [
      stood(supporting, 0.05 * set),
      {
        time: 0.45 * set,
        leave: end,
        place: fourth[supporting],
        bears: true,
        clearance,
        hold: support,
      },
    ];
    const workingKeys: IAutoMovieMotionHumanDanceFootKey[] = [
      stood(working, 0.55 * set),
      {
        time: 0.95 * set,
        leave: prepared,
        place: fourth[working],
        bears: true,
        clearance,
      },
      {
        time: risen,
        leave: turned,
        place: retire(risen),
        bears: false,
        clearance,
        hold: retire,
      },
      {
        time: landed,
        leave: end,
        place: fourth[working],
        bears: true,
        clearance,
      },
    ];
    return {
      end: end,
      left: supporting === "left" ? supportingKeys : workingKeys,
      right: supporting === "left" ? workingKeys : supportingKeys,
      hips,
      yaw,
      joints: (): IAutoMovieMotionHumanPosture["joints"] => arms,
      instants: [
        { name: "prepare", time: prepared },
        { name: "turn", time: risen },
        { name: "land", time: turned },
        { name: "relax", time: landed },
      ],
    };
  }

  /*
   * A ratio held within [0, 1].
   */
  function clamp(ratio: number): number {
    return Math.max(0, Math.min(1, ratio));
  }
}
