import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanMartialArt,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionManner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDominance } from "../../authoring/AutoMovieMotionHumanDominance";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { humanArmPlannedTogether } from "../arm-pose-planning/humanArmPlannedTogether";
import { humanPlacedArm } from "../arm-trajectory/humanPlacedArm";
import { HUMAN_POSTURE_KNEE } from "../body-kinematics/HUMAN_POSTURE_KNEE";
import { oppositeHumanSide } from "../body-kinematics/oppositeHumanSide";
import { prepareLowerHumanPosture } from "../body-kinematics/prepareLowerHumanPosture";
import { prepareHumanFrame } from "../floor-support/crawl/prepareHumanFrame";
import { prepareMotionClock } from "../floor-support/kneeling/prepareMotionClock";
import { HumanFootRotation } from "../foot-support/HumanFootRotation";
import { humanFootPitch } from "../foot-support/humanFootPitch";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { prepareHumanLegArc } from "../limb-chain-placement/prepareHumanLegArc";
import { composeMotionHumanAction } from "../phase-clock/composeMotionHumanAction";
import { humanBaseStill } from "../stance-preparation/humanBaseStill";
import {
  prepareStrikingFootPoint,
} from "../striking-guard/prepareStrikingFootPoint";
import { prepareStrikingStanceSink } from "../striking-guard/prepareStrikingStanceSink";
import { readStrikingStanceFacing } from "../striking-guard/readStrikingStanceFacing";
import { prepareStrikingLegGoal } from "../striking-legs/prepareStrikingLegGoal";
import { readStrikingLegBend } from "../striking-legs/readStrikingLegBend";
import { readStrikingEntryFeet } from "../striking-target/readStrikingEntryFeet";
import { FORM } from "./martial-art-stance-forms/FORM";
import { GUARDS } from "./martial-art-stance-forms/GUARDS";
import type { IForm } from "./martial-art-stance-forms/IForm";
import type { IGuard } from "./martial-art-stance-forms/IGuard";
import type { Kind } from "./martial-art-stance-forms/Kind";
import { martialArtGuardSite } from "./martialArtGuardSite";
import { martialArtStanceClock } from "./martialArtStanceClock";
import { prepareHumanPlacedJoint } from "./prepareHumanPlacedJoint";
import { prepareMartialArtStanceTurn } from "./prepareMartialArtStanceTurn";
import { readMartialArtQuantity } from "./readMartialArtQuantity";

/**
 * A lead step into two linked planted weight shifts and a return to entry. The
 * karate form links a front and back stance with a chambered fist and a
 * switching arm path. Tai chi links a forward shift and a rollback with open
 * palms and comparatively quiet torso carriage. The Shotokan stepping study and
 * the tai chi push case study distinguish the movement families. The taekwondo
 * reset turns a bladed, upright stance under a low sparring guard; the Muay
 * Thai reset keeps a square, lower stance under a high guard. The capoeira
 * ginga steps the lead foot back behind the middle of the stance, the third
 * corner of its triangle, and returns; the sumo shiko lifts the foot high to
 * the side and stamps it down wide; the wing chun stance takes a short step
 * under the centreline guard. A guard rises with the lead step, holds through
 * both transfers and lowers on the return. All blocking values are provisional
 * choices for the take.
 * Parameter context: The martial-art law's actual entering pose and body.
 * Parameter kind: Which form phrase to author.
 * Parameter hold: Seconds to hold the second stance before the return.
 * Parameter manner: Timing and extent modifiers from the action's shared manner.
 * Returns: The support and arm phrase on a single timeline.
 * ://pubmed.ncbi.nlm.nih.gov/34269821/
 * ://pmc.ncbi.nlm.nih.gov/articles/PMC1724683/
 * @see https://pubmed.ncbi.nlm.nih.gov/34269821/
 * @see https://pmc.ncbi.nlm.nih.gov/articles/PMC1724683/
 */
export function MartialArtStancePhrase(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanMartialArt.IParams>,
  kind: Kind,
  hold: number,
  manner: IAutoMovieMotionManner.IModifiers,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, params } = context;
  const m: typeof body.measure = body.measure;
  // The form's blocking, as deep and as quick as this practitioner takes it
  // in this take.
  const blocked: IForm = FORM[kind];
  const depthQ: IAutoMovieMotionHumanVariation.IQuantified =
    readMartialArtQuantity(context, "depth");
  const tempoQ: IAutoMovieMotionHumanVariation.IQuantified =
    readMartialArtQuantity(context, "tempo");
  const depth: number = depthQ.value;
  const tempo: number = tempoQ.value;
  const form: IForm = {
    ...blocked,
    stride: blocked.stride * depth,
    knee: blocked.knee * depth,
    step: blocked.step * tempo,
    shift: [blocked.shift[0] * tempo, blocked.shift[1] * tempo],
  };
  const karate: boolean = form.arms === "karate";
  // Absent, the lead is the foot opposite the dominant hand.
  const lead: AutoMovieHumanSide =
    params.lead ??
    AutoMovieMotionHumanDominance.other(AutoMovieMotionHumanDominance.hand(context));
  const rear: AutoMovieHumanSide = oppositeHumanSide(lead);
  const feet: ReturnType<typeof readStrikingEntryFeet> =
    readStrikingEntryFeet(entry);
  const sole: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: prepareHumanFootOffset(body, "left", "ball")(),
    right: prepareHumanFootOffset(body, "right", "ball")(),
  };
  const start: IAutoMovieMotionHumanPosture = entry.posture;
  const axis: ReturnType<typeof prepareHumanFrame> = prepareHumanFrame({
    origin: feet[rear].ankle,
    yaw: start.yaw,
  });
  const oldLead: IAutoMovieVector3 = axis.local(feet[lead].ankle);
  // The ginga steps back to its triangle's third corner; the shiko widens.
  const reach: number = form.stride * m.stature * manner.extent;
  const finish: IAutoMovieMotionHumanFoot.IPlacement = {
    ankle: axis.point({
      ...oldLead,
      x: form.lateral
        ? oldLead.x + (lead === "left" ? reach : -reach)
        : oldLead.x / (form.stride < 0 ? 2 : 1),
      z:
        form.stride < 0
          ? reach
          : form.lateral
            ? oldLead.z
            : Math.max(oldLead.z, reach),
    }),
    rotation: HumanFootRotation(start.yaw, humanFootPitch(feet[lead].rotation)),
  };
  const advanceFoot: ReturnType<typeof prepareHumanLegArc> = prepareHumanLegArc(
    feet[lead],
    finish,
    (form.lift ?? 0.025) * m.stature,
  );
  const pointFoot: ReturnType<typeof prepareStrikingFootPoint> =
    prepareStrikingFootPoint(body, lead);
  const centreAt: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
    AutoMovieEngineVector3.prepareLerp(feet[rear].ankle, finish.ankle);
  const turn: ReturnType<typeof prepareMartialArtStanceTurn> =
    prepareMartialArtStanceTurn(form, lead);
  const sinkAt: ReturnType<typeof prepareStrikingStanceSink> =
    prepareStrikingStanceSink(body, form.knee);
  const planted: Record<AutoMovieHumanSide, IAutoMovieVector3> =
    lead === "left"
      ? { left: finish.ankle, right: feet.right.ankle }
      : { left: feet.left.ankle, right: finish.ankle };
  const bearing: IAutoMovieHumanLimbGoal = prepareStrikingLegGoal(
    feet[rear].ankle,
    readStrikingLegBend(body, feet[rear]),
    feet[rear].rotation,
    true,
    sole[rear],
  );
  const clock: IAutoMovieMotionClock = martialArtStanceClock(
    form,
    hold,
    manner,
  );

  const open: (t: number) => number = clock.envelope(
    ["start", "ready"],
    ["relax", "end"],
  );
  const fore: ReturnType<typeof prepareMotionClock> = prepareMotionClock(
    clock,
    "strokeStart",
    "stroke",
  );
  const back: ReturnType<typeof prepareMotionClock> = prepareMotionClock(
    clock,
    "stroke",
    "strokeEnd",
  );
  const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
    start: clock.time("start"),
    ready: clock.time("ready"),
    relax: clock.time("relax"),
    end: clock.time("end"),
  };
  const lower = prepareLowerHumanPosture(body);
  const contact: IAutoMovieMotionHumanContactWindow[] = [
    {
      part: `${rear}Foot`,
      kind: "plant",
      start: 0,
      end: 1,
      support: { kind: "ground" },
    },
    {
      part: `${lead}Foot`,
      kind: "plant",
      start: span.ready / clock.end,
      end: span.relax / clock.end,
      support: { kind: "ground" },
    },
  ];
  const legs: IAutoMovieMotionHumanPrimitive = {
    channels: ["root", "trunk", "leftLeg", "rightLeg"],
    start: 0,
    end: clock.end,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
      _before?: IAutoMovieMotionHumanPrimitive.Reader,
    ): IAutoMovieMotionHumanPosture => {
      const shown: number = open(t);
      const advance: number = fore.progress(t);
      const recover: number = back.progress(t);
      const transfer: number =
        form.weight[0] + form.weight[1] * advance - form.weight[2] * recover;
      // The moving foot points its toes in the air (`StrikingFootPoint`).
      const moving: IAutoMovieMotionHumanFoot.IPlacement = pointFoot(
        advanceFoot(shown),
        Math.sin(Math.PI * shown),
      );
      const centre: IAutoMovieVector3 = centreAt(transfer);
      const yaw: number = start.yaw + turn(shown, recover);

      const horizontal: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
        posture.root,
        { ...centre, y: posture.root.y },
      )(shown);
      const sink: number = sinkAt(centre, yaw, planted);
      const joints: IAutoMovieMotionHumanPosture["joints"] =
        readStrikingStanceFacing(posture.joints, yaw - start.yaw);
      // These forms bear on the visible sole. The generic striking goals
      // lock the MTP joint above it, so an ankle rotated by the range fit
      // can leave that joint fixed while shifting the ball on the floor.
      const stepping: IAutoMovieHumanLimbGoal = prepareStrikingLegGoal(
        moving.ankle,
        readStrikingLegBend(body, moving),
        moving.rotation,
        shown === 0 || shown === 1,
        sole[lead],
      );
      const goals: IAutoMovieMotionHumanPosture["limbs"] =
        lead === "left"
          ? { leftLeg: stepping, rightLeg: { ...bearing } }
          : { leftLeg: { ...bearing }, rightLeg: stepping };
      const minimumKnee: number =
        HUMAN_POSTURE_KNEE + shown * (form.knee - HUMAN_POSTURE_KNEE);
      return lower(minimumKnee)({
        ...posture,
        root: {
          ...horizontal,
          y: horizontal.y + Math.min(0, sink - start.root.y) * shown,
        },
        yaw,
        joints,
        limbs: { ...posture.limbs, ...goals },
      });
    },
  };
  const primitives: IAutoMovieMotionHumanPrimitive[] = [legs];
  const guard: IGuard | undefined =
    form.arms === "highGuard" ||
    form.arms === "lowGuard" ||
    form.arms === "centreline"
      ? GUARDS[form.arms]
      : undefined;
  const fist: boolean = karate || guard !== undefined;
  const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
  for (const side of sides) {
    const shoulder: ReturnType<typeof prepareHumanPlacedJoint> =
      prepareHumanPlacedJoint(body, `${side}UpperArm`);
    const arm: number = m.upperArm + m.forearm;
    const outward: number = side === "left" ? 1 : -1;
    const near: IAutoMovieVector3 = {
      x: (karate ? 0.75 : -0.5) * outward * m.forearmRadius,
      y: (karate ? -0.72 : -0.34) * m.upperArm,
      z: (karate ? 0.25 : 0.32) * arm,
    };
    const far: IAutoMovieVector3 = {
      x: (karate ? -0.5 : 0) * outward * m.forearmRadius,
      y: -0.22 * m.upperArm,
      z: (karate ? 0.62 : 0.65) * arm,
    };
    const swingAt: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
      AutoMovieEngineVector3.prepareLerp(near, far);
    const guardSite: IAutoMovieVector3 | undefined =
      guard === undefined
        ? undefined
        : martialArtGuardSite(side === lead ? guard.lead : guard.rear, side, m);
    primitives.push(
      ...humanPlacedArm({
        body,
        side,
        start: 0,
        end: clock.end,
        span,
        // The clock is the law's own, lengthened by a slower tempo.
        together: humanArmPlannedTogether(
          context.handover,
          true,
          context.tempo,
        ),
        rest: prepareHumanArmAnglesAngles(side)(entry.pose),
        weight: open,
        surface: fist ? "fist" : "palm",
        shape: fist ? "fist" : "flat",
        bend: fist ? "tucked" : "front",
        place: (
          posture: IAutoMovieMotionHumanPosture,
          t: number,
        ): ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> => {
          // Hand sites ride the lowering torso. The shared grid's standing
          // heights would lift the hands relative to the shoulders as the
          // stance sinks, especially when the fist leaves the waist chamber.
          const frame: ReturnType<typeof prepareHumanFrame> = prepareHumanFrame(
            {
              origin: shoulder(posture),
              yaw: posture.yaw,
            },
          );
          const facing: IAutoMovieVector3 = frame.direction({
            x: 0,
            y: 0,
            z: 1,
          });

          // A guard holds one site from the lead step to the return; the
          // weight raises and lowers it (`martialArtGuardSite`).
          if (guardSite !== undefined)
            return { point: frame.point(guardSite), facing };
          const advance: number = fore.progress(t);
          const recover: number = back.progress(t);
          const swing: number = karate
            ? side === lead
              ? 1 - recover
              : recover
            : advance * (1 - recover);
          const rollBack: number = karate
            ? 0
            : outward * 4 * recover * (1 - recover) * m.forearmRadius;
          const site: IAutoMovieVector3 = swingAt(swing);
          return {
            point: frame.point({ ...site, x: site.x + rollBack }),
            facing,
            ...(karate ? {} : { forward: { x: 0, y: 1, z: 0 } }),
          };
        },
      }),
    );
  }
  return {
    ...composeMotionHumanAction({
      base: humanBaseStill(clock.end, start, contact),
      clock,
      primitives,
    }),
    variations: [depthQ.use, tempoQ.use],
  };
}
