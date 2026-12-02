import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionManner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { humanBaseStill } from "../../compose/internal/humanBaseStill";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { motionClock } from "../../compose/internal/motionClock";
import { motionManner } from "../../compose/internal/motionManner";
import { supportBalance } from "../../compose/locomotion/supportBalance";
import { prepareBearingTrunkBalance } from "../../everyday/internal/prepareBearingTrunkBalance";
import { CrawlData } from "../../floor/internal/CrawlData";
import { crawlContacts } from "../../floor/internal/crawlContacts";
import { crawlCorrected } from "../../floor/internal/crawlCorrected";
import { crawlTrajectory } from "../../floor/internal/crawlTrajectory";
import { crawlCrawling } from "../../floor/internal/crawlCrawling";
import { crawlDown } from "../../floor/internal/crawlDown";
import { crawlFeet } from "../../floor/internal/crawlFeet";
import { crawlFootPlacing } from "../../floor/internal/crawlFootPlacing";
import { crawlFrame } from "../../floor/internal/crawlFrame";
import { crawlInchworm } from "../../floor/internal/crawlInchworm";
import { crawlKneeling } from "../../floor/internal/crawlKneeling";
import { crawlLanded } from "../../floor/internal/crawlLanded";
import { crawlNominal } from "../../floor/internal/crawlNominal";
import { crawlPitch } from "../../floor/internal/crawlPitch";
import { crawlPosed } from "../../floor/internal/crawlPosed";
import { crawlPrint } from "../../floor/internal/crawlPrint";
import { crawlSolvedPitch } from "../../floor/internal/crawlSolvedPitch";
import { crawlUnder } from "../../floor/internal/crawlUnder";
import { crawlWayDown } from "../../floor/internal/crawlWayDown";
import { crawlWhole } from "../../floor/internal/crawlWhole";
import { prepareDryKneeSupport } from "../../floor/internal/prepareDryKneeSupport";
import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import type { prepareHumanFootAt } from "../../posture/internal/prepareHumanFootAt";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { floorEntryStart } from "./floorEntry";
import { planStand } from "../locomotion/stand";
import type { IFloorEntryStart } from "./floorEntry";
import { humanFrameForward } from "../../posture/internal/humanFrameForward";
import { prepareHumanFrameLocal } from "../../posture/internal/humanFrameLocal";
import type { IHumanPlan } from "../prepared/IHumanPlan";

/*
 * Prepare a prone crawl from standing or an existing floor base. Knees and
 * bear share the diagonal contact and travel trajectory. Inchworm uses successive
 * fitted support stances to fold, walk the hands out and feet in, and stand.
 */
export function motionHumanCrawl(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrawl.IParams>,
): IHumanPlan {
  if (context.params.kind === "inchworm")
    return supportBalance(context, crawlInchworm.plan(context));
  const bear: boolean = context.params.kind === "bear";
  const body: IAutoMovieMotionHumanBody = context.body;
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const cycles: number = AutoMovieMotionHumanRefusal.Bound.whole(
    "count",
    context.params.count ?? 3,
  );
  const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
    context,
    context.params.manner,
  );

  // Entered on the knees or crouched over the hands, the crawl measures
  // from a stance over the entry's hips and gets down from the entry.
  const { standing, entered }: IFloorEntryStart = floorEntryStart(
    context,
    "crawl",
    "hips",
    (): IAutoMovieMotionHumanPosture =>
      planStand({ ...context, params: { hold: 1 } }).posture(0),
  );
  const yaw: number = standing.yaw;
  const measured: IAutoMovieMotionHumanFrame = {
    origin: { ...standing.root, y: 0 },
    yaw,
  };
  const forward: IAutoMovieVector3 = humanFrameForward(yaw);

  // Each wrist over its flat palm on the floor, floor frame from the palm;
  // the body tilted by a pitch, and the root under its hip joints.
  const sides: readonly ["left", "right"] = ["left", "right"] as const;
  const wrists: Record<AutoMovieHumanSide, IAutoMovieVector3> =
    crawlFrame.wrists(body, standing, forward);
  const laid: ReturnType<typeof crawlFrame.prepareLaid> =
    crawlFrame.prepareLaid(body, forward);
  const posed: (
    degrees: number,
  ) => (ratio: number, hike?: number) => IAutoMovieMotionHumanPosture =
    crawlPosed({ body, yaw });
  const rootFor: ReturnType<typeof crawlFrame.prepareRootFor> =
    crawlFrame.prepareRootFor(body);

  // The trunk's pitch: the one that puts the posed shoulders an arm at
  // `CrawlData.ARM` of its length over the wrists, the hip joints a thigh over the
  // knees, which a bear crawl holds `CrawlData.HOVER` off the floor.
  const knee: number = m.shankRadius + (bear ? CrawlData.HOVER : 0);
  const hipY: number = knee + m.thigh;
  const shoulderY: number =
    (wrists.left.y + wrists.right.y) / 2 +
    CrawlData.ARM * (m.upperArm + m.forearm);
  const solved: ReturnType<typeof crawlPitch> = crawlSolvedPitch({
    body,
    measured,
    hipY,
    shoulderY,
    posed,
  });
  const pitch: number = solved.pitch;
  const bones: ReturnType<typeof crawlPitch>["bones"] = solved.bones;
  const localOf: ReturnType<typeof prepareHumanFrameLocal> =
    prepareHumanFrameLocal(measured);
  function local(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
    return localOf(bones[AutoMovieEngineBoneIndex[bone]]!.worldPosition);
  }

  // Nominal limb places relative to the hips' travel, floor frame: each
  // palm where its wrist stands under the shoulder, each knee under its
  // hip joint.
  const under: (side: AutoMovieHumanSide) => IAutoMovieVector3 = crawlUnder({
    local,
    wrists,
  });
  const nominal: Record<IAutoMovieMotionHumanCrawl.Limb, IAutoMovieVector3> =
    crawlNominal({ under, local, knee });

  // The gait: the cycle, the stride, the swing.
  const period: number =
    CrawlData.CYCLE * Math.sqrt(m.hipHeight / 0.93) * modifiers.tempo;
  const stride: number = CrawlData.STRIDE * m.thigh;
  const speed: number = stride / period;
  const swing: number = (1 - CrawlData.DUTY) * period;
  const limbs: IAutoMovieMotionHumanCrawl.Limb[] = [
    "leftHand",
    "rightHand",
    "leftKnee",
    "rightKnee",
  ];

  // A limb's floor point: footprint j sits a stride ahead of j - 1, centred
  // on its stance, the first ones side by side where the limbs land. A
  // stance runs from the swing's end, `CrawlData.PHASES + 1 - CrawlData.DUTY`, for `CrawlData.DUTY` of
  // the cycle, so its middle is `CrawlData.DUTY / 2` before the next swing's start.
  function centred(
    limb: IAutoMovieMotionHumanCrawl.Limb,
  ): (j: number) => number {
    const phase: number = CrawlData.PHASES[limb];
    return (j: number): number => j + phase - CrawlData.DUTY / 2;
  }
  const landed: number = crawlLanded({ limbs, centred });

  // Each foot tucked on its toes behind its knee, solved once and carried
  // with the knee, the crawl standing where the tucked balls are the
  // standing ones, so the feet stay where they stood as the body gets down.
  const { frame, tucks }: ReturnType<typeof crawlFeet.planted> =
    crawlFeet.planted(
      body,
      standing,
      measured,
      { left: nominal.leftKnee, right: nominal.rightKnee },
      stride * landed,
    );

  // Only the contact point changes as each tucked foot follows its knee.
  const placing: (
    side: AutoMovieHumanSide,
  ) => ReturnType<typeof prepareHumanFootAt> = crawlFootPlacing({
      body,
      tucks,
    });
  const placements: Record<AutoMovieHumanSide, ReturnType<typeof placing>> = {
    left: placing("left"),
    right: placing("right"),
  };
  const footContacts: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: prepareHumanFootOffset(body, "left", "mtp")(),
    right: prepareHumanFootOffset(body, "right", "mtp")(),
  };
  const print: (
    limb: IAutoMovieMotionHumanCrawl.Limb,
  ) => (j: number) => IAutoMovieVector3 = crawlPrint({
    frame,
    nominal,
    stride,
    landed,
    centred,
  });

  // The posture on hands and knees with each limb at a place and the hips'
  // middle `level` metres along, each hip joint a thigh from its knee
  // (`crawlFrame.over`); on the way down the hips sit `back` behind and
  // the trunk leans by `lean` of its pitch.
  const separation: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(
      local("leftUpperLeg"),
      local("rightUpperLeg"),
    ),
  );
  const kneeling: (
    posture: IAutoMovieMotionHumanPosture,
    at: (limb: IAutoMovieMotionHumanCrawl.Limb) => IAutoMovieVector3,
    level: number,
    back: number,
    lean: number,
    palms?: boolean,
  ) => IAutoMovieMotionHumanPosture = crawlKneeling({
    m,
    frame,
    forward,
    nominal,
    separation,
    pitch,
    posed,
    rootFor,
    sides,
    tucks,
    placements,
    footContacts,
    laid,
  });

  // From standing the supports take the body in turn, each foot rolling
  // onto its tucked place; the sit lowers the hips onto the knees and back
  // over the heels, the kneel's lowering and sitting back.
  const down: crawlDown.IDown | null = crawlWayDown({
    entered,
    body,
    standing,
    context,
    period,
    kneeling,
    print,
    pitch,
    tucks,
    bear,
  });
  const downAt: number = down?.seconds ?? CrawlData.DOWN;
  const handsDown: number = down?.hands ?? CrawlData.DOWN;

  // The clock: getting down, the cycles, a settle.
  const instants: IAutoMovieMotionClockInstant[] = [
    { name: "down", time: downAt },
  ];
  function lift(
    limb: IAutoMovieMotionHumanCrawl.Limb,
  ): (k: number) => number {
    const phase: number = CrawlData.PHASES[limb];
    return (k: number): number => downAt + (k - 1 + phase) * period;
  }
  for (const limb of limbs) {
    const liftOf: ReturnType<typeof lift> = lift(limb);
    for (let k: number = 1; k <= cycles; k++) {
      const lifted: number = liftOf(k);
      instants.push(
        { name: `${limb}Liftoff${k}`, time: lifted },
        { name: `${limb}Touchdown${k}`, time: lifted + swing },
      );
    }
  }
  const end: number = downAt + cycles * period + 0.3;
  const clock: IAutoMovieMotionClock = motionClock(end, instants);
  const requested: IAutoMovieMotionHumanBalance.Window = HumanPhysics.fromClock(
    context.params,
    {},
    context.offset,
    clock,
    context.time,
  );
  const window: IAutoMovieMotionHumanBalance.Window =
    requested?.by === "hips"
      ? down === null
        ? null
        : HumanPhysics.prepareDuring(requested)(0, down.seconds)
      : requested;
  const place: (
    limb: IAutoMovieMotionHumanCrawl.Limb,
  ) => (t: number) => IAutoMovieVector3 = crawlTrajectory({
    limbs,
    cycles,
    print,
    lift,
    swing,
    handLift: CrawlData.LIFT,
    kneeLift: CrawlData.KNEE_LIFT,
  });
  // The hips travel at a constant speed once down.
  const crawling: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieMotionHumanPosture = crawlCrawling({
    kneeling,
    place,
    speed,
    cycles,
    period,
    downAt,
  });

  const whole: IAutoMovieMotionHumanPrimitive = crawlWhole({
    duration: end,
    down,
    downAt,
    window,
    crawling,
    body,
    entered,
    clock,
    standing,
  });
  const kneesDown: number =
    down?.knees ??
    (context.entry.base.kind === "kneeling" ? 0 : CrawlData.DOWN);
  const contacts: IAutoMovieMotionHumanContactWindow[] = crawlContacts({
    cycles,
    handsDown,
    lift,
    swing,
    duration: end,
    kneesDown,
    bear,
    support: {
      left: HumanSupportFrame.contact(context, "leftFoot"),
      right: HumanSupportFrame.contact(context, "rightFoot"),
    },
  });

  const adjust: IAutoMovieMotionHumanPrimitive["write"] =
    prepareBearingTrunkBalance(body, window, end, contacts);
  // A crawl ends on the hands and the knees, or crouched over the hands
  // and the feet, and the next act is entered on that base.
  return prepareDryKneeSupport(context, {
    ...composeMotionHumanAction({
      base: humanBaseStill(end, standing, contacts),
      clock,
      contact: "down",
      primitives: [
        window?.by !== "trunk"
          ? whole
          : crawlCorrected(window, whole, adjust, standing),
      ],
    }),
    ...HumanPhysics.declared(context.params, window),
    base: { kind: bear ? "crouched" : "kneeling" },
  });
}
