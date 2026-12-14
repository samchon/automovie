import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCrossing,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanStepVault,
  IAutoMovieMotionHumanSupport,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanBodyFitExterior } from "../body-fit/exterior/prepareHumanBodyFitExterior";
import { prepareHumanFootPoint } from "../dance-choreography/prepareHumanFootPoint";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { supportPlan } from "../locomotion/supportPlan";
import { readHumanFrameProp } from "../reference-frames/readHumanFrameProp";
import type { IHumanFramePrepared } from "../stair-contact/IHumanFramePrepared";
import type { IExtent as ICrossingSurfaceExtent } from "../terrain/crossing-surface/IExtent";
import { prepareRead as crossingSurfacePrepareRead } from "../terrain/crossing-surface/prepareRead";
import { FOOT_DEPTH as PLAN_NAMED_VAULT_DATA_FOOT_DEPTH } from "../terrain/plan-named-vault-data/FOOT_DEPTH";
import { PALM_DEPTH as PLAN_NAMED_VAULT_DATA_PALM_DEPTH } from "../terrain/plan-named-vault-data/PALM_DEPTH";
import { prepareCrossingClearance } from "../terrain/prepareCrossingClearance";
import { stepVaultSupport } from "../terrain/stepVaultSupport";
import { admitTop as planNamedVaultAdmitTop } from "./plan-named-vault/admitTop";
import { planVaultTransfers } from "./prepare-plan-named-vault/planVaultTransfers";
import { prepareVaultFit } from "./prepare-plan-named-vault/prepareVaultFit";

/**
 * Cross a named fixed top on one palm and the opposite foot. Solve the
 * transfers against the actual fixture and check the displayed body between
 * contact changes before publishing the standing exit.
 */
export function preparePlanNamedVault(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrossing.IParams>,
  frame: IHumanFramePrepared,
): (
  ref: IAutoMovieMotionHumanCrossing.ISurface,
  hand: AutoMovieHumanSide,
) => ReturnType<typeof supportPlan> {
  const body: IAutoMovieMotionHumanBody = context.body;
  const measure: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const surface: ReturnType<typeof crossingSurfacePrepareRead> = crossingSurfacePrepareRead(
    context,
    frame,
  );
  const stand: ReturnType<typeof prepareStandPosture> = prepareStandPosture(
    body,
  );
  return (
    ref: IAutoMovieMotionHumanCrossing.ISurface,
    hand: AutoMovieHumanSide,
  ): ReturnType<typeof supportPlan> => {
    const measured: ReturnType<typeof surface> = surface(ref);
    if (!measured.success) return measured;
    const deck: ICrossingSurfaceExtent = measured.value;

    // The top must start ahead, within a leg length, and stay below the hip by
    // half its height, the range a step vault's stepping foot reaches.
    const admitted: ReturnType<typeof planNamedVaultAdmitTop> = planNamedVaultAdmitTop(
      context,
      deck,
      measure.hipHeight,
      ref.point,
    );
    if (!admitted.success) return admitted;
    const yaw: number = context.entry.posture.yaw;
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
      context.entry.pose,
    );
    const exit: IAutoMovieMotionHumanPosture = stand(
      frame.point({ x: 0, y: 0, z: deck.far + 1.2 * measure.footLength }),
      yaw,
    );
    function exitToe(side: AutoMovieHumanSide): IAutoMovieVector3 {
      const leg: IAutoMovieHumanLimbGoal = (
        side === "left" ? exit.limbs.leftLeg : exit.limbs.rightLeg
      )!;
      return prepareHumanFootPoint(body, side, "mtp")()({
        ankle: leg.point,
        rotation: leg.rotation!,
      });
    }
    function fixed(
      at: IAutoMovieVector3,
    ): IAutoMovieMotionHumanStepVault.ITarget {
      return {
        kind: "point",
        at,
        frame: "world",
        normal: { x: 0, y: 1, z: 0 },
      };
    }

    // Palm and foot share the top's width about its middle, no wider than
    // the chest, the hand on its own side.
    const half: number = Math.min(
      0.35 * (deck.right - deck.left),
      0.42 * measure.chestBreadth,
    );
    const sign: number = hand === "left" ? 1 : -1;
    const middle: number = (deck.left + deck.right) / 2;
    const palm: IAutoMovieVector3 = frame.point({
      x: middle + sign * half,
      y: deck.height,
      z: deck.near + PLAN_NAMED_VAULT_DATA_PALM_DEPTH * (deck.far - deck.near),
    });
    const opposite: AutoMovieHumanSide = hand === "left" ? "right" : "left";
    const step: IAutoMovieVector3 = frame.point({
      x: middle - sign * half,
      y: deck.height + exitToe(opposite).y,
      z: deck.near + PLAN_NAMED_VAULT_DATA_FOOT_DEPTH * (deck.far - deck.near),
    });
    const palmId: string = ref.point + ":palm";
    const footId: string = ref.point + ":foot";
    const marks: number[] = [];
    const clearance: ReturnType<typeof prepareCrossingClearance> =
      prepareCrossingClearance(context, [ref.prop], {
        allowance: AutoMovieEngineFilmTolerance.RIGID,
        bearingAllowance: AutoMovieEngineFilmTolerance.RIGID,
        marks,
      });
    if (!clearance.success) return clearance;
    const fixture: IAutoMovieMotionHumanPropReader = readHumanFrameProp(
      context,
      ref.prop,
    )!;
    const exterior: ReturnType<typeof prepareHumanBodyFitExterior> =
      prepareHumanBodyFitExterior(body, {
        bones: body.colliders.bones,
        obstacles: [
          {
            subject: ref.prop,
            part: ref.point,
            pose: fixture.frame(context.offset),
            shapes: fixture.prop.shapes!,
          },
        ],
      });
    if (!exterior.success) return { ...exterior, value: null };
    const params: IAutoMovieMotionHumanSupport.IParams = stepVaultSupport({
      hand,
      entry: {
        left: fixed(bones[AutoMovieEngineBoneIndex.leftToes]!.worldPosition),
        right: fixed(bones[AutoMovieEngineBoneIndex.rightToes]!.worldPosition),
      },
      palm: { kind: "prop", subject: ref.prop, point: palmId },
      step: { kind: "prop", subject: ref.prop, point: footId },
      exit: { left: fixed(exitToe("left")), right: fixed(exitToe("right")) },
    });
    const support: ReturnType<typeof supportPlan> = planVaultTransfers(
      { ...context, params },
      frame,
      deck,
      hand,
      step,
      exit,
      prepareVaultFit(
        body,
        frame,
        deck,
        context.entry.posture,
        exit,
        hand,
        palm,
        exterior.value,
      ),
    );
    if (!support.success) return support;
    const plan: IAutoMovieMotionHumanActionPlan = {
      ...support.value,
      base: { kind: "standing" },
    };
    for (const event of plan.events) marks.push(event.time);
    const checked: ReturnType<typeof clearance.value> = clearance.value(plan);
    const verified: IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, null> = checked.success
      ? { ...checked, value: plan }
      : checked;
    return support.warnings === undefined
      ? verified
      : {
          ...verified,
          warnings: [...support.warnings, ...(verified.warnings ?? [])],
        };
  };
}
