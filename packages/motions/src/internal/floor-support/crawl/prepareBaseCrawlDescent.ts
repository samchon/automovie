import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { expectHumanBase } from "../../entry-support/expectHumanBase";
import { standEntry } from "../../../compose/locomotion/standEntry";
import { CRAWL_ARM } from "./CRAWL_ARM";
import { crawlContacts } from "./crawlContacts";
import { crawlDown } from "./crawlDown";
import type {
  ICrawlDescentInput,
} from "./ICrawlDescentInput";
import {
  resolvePlantedCrawlFoot,
} from "./resolvePlantedCrawlFoot";
import { crawlFootPlacing } from "./crawlFootPlacing";
import {
  findCrawlWristOffsets,
} from "./findCrawlWristOffsets";
import {
  prepareCrawlRootForHips,
} from "./prepareCrawlRootForHips";
import {
  prepareCrawlLaidPalms,
} from "./prepareCrawlLaidPalms";
import { crawlKneeling } from "./crawlKneeling";
import { crawlNominal } from "./crawlNominal";
import { crawlPosed } from "./crawlPosed";
import { crawlSolvedPitch } from "./crawlSolvedPitch";
import { crawlUnder } from "./crawlUnder";
import { KNEEL_PHASE_SECONDS } from "../kneeling/KNEEL_PHASE_SECONDS";
import { prepareDryKneeSupport } from "../kneeling/prepareDryKneeSupport";
import { planHumanAction } from "../../../compose/prepared/planHumanAction";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { humanFrameForward } from "../../../posture/internal/humanFrameForward";
import { prepareHumanFootOffset } from "../../../posture/internal/prepareHumanFootOffset";
import { prepareHumanFrameLocal } from "../../../posture/internal/prepareHumanFrameLocal";
import { prepareHumanFramePoint } from "../../../posture/internal/prepareHumanFramePoint";
import { admitBasePhaseSupport } from "../../../authoring/internal/admitBasePhaseSupport";
import { prepareBasePhasePlan } from "../../../authoring/internal/prepareBasePhasePlan";

/** Prepare the crawl kernel's descent without preparing a gait cycle. */
export function prepareBaseCrawlDescent<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ICrawlDown<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  expectHumanBase(context, "standing");
  const standing: IAutoMovieMotionHumanPosture = standEntry(context);
  const { body, entry } = context;
  const { phases } = props;
  const start: number = phases.time(props.start);
  const palms: number = phases.time(props.palms);
  const end: number = phases.time(props.end);
  if (!(0 <= start && start < palms && palms < end && end <= phases.end))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "palms",
      value: palms,
      reason: "the palm landing must be between the start and end of the descent",
      fix: "order start, palms and end within the phases",
    });
  const support: Readonly<Record<"left" | "right", IAutoMovieMotionHumanContactWindow.ISupport>> =
    admitBasePhaseSupport(context, phases.end);
  if (
    props.posture === "prone" ||
    support.left.kind !== "ground" ||
    support.right.kind !== "ground" ||
    (support.left.height ?? 0) !== 0 ||
    (support.right.height ?? 0) !== 0
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: props.posture === "prone" ? "posture" : "support",
      value: props.posture === "prone" ? props.posture : support,
      reason: "this descent transfers onto both knees and palms on the ground plane",
      fix: "use quadruped on the ground or a separate lying transition",
    });

  const m = body.measure;
  const yaw: number = standing.yaw;
  const measured: IAutoMovieMotionHumanFrame = {
    origin: { ...standing.root, y: 0 },
    yaw,
  };
  const forward: IAutoMovieVector3 = humanFrameForward(yaw);
  const wrists = findCrawlWristOffsets(body, standing, forward);
  const posed = crawlPosed({ body, yaw });
  const knee: number = m.shankRadius;
  const { pitch, bones } = crawlSolvedPitch({
    body,
    measured,
    hipY: knee + m.thigh,
    shoulderY: (wrists.left.y + wrists.right.y) / 2 +
      CRAWL_ARM * (m.upperArm + m.forearm),
    posed,
  });
  const localOf = prepareHumanFrameLocal(measured);
  const local = (bone: AutoMovieHumanoidBone): IAutoMovieVector3 =>
    localOf(bones[AutoMovieEngineBoneIndex[bone]]!.worldPosition);
  const nominal = crawlNominal({
    under: crawlUnder({ local, wrists }),
    local,
    knee,
  });
  const { frame, tucks } = resolvePlantedCrawlFoot(
    body,
    standing,
    measured,
    { left: nominal.leftKnee, right: nominal.rightKnee },
    0,
  );
  const point = prepareHumanFramePoint(frame);
  const first: Record<IAutoMovieMotionHumanCrawl.Limb, IAutoMovieVector3> = {
    leftHand: point(nominal.leftHand),
    rightHand: point(nominal.rightHand),
    leftKnee: point(nominal.leftKnee),
    rightKnee: point(nominal.rightKnee),
  };
  const place = crawlFootPlacing({ body, tucks });
  const kneeling = crawlKneeling({
    m,
    frame,
    forward,
    nominal,
    separation: AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        local("leftUpperLeg"),
        local("rightUpperLeg"),
      ),
    ),
    pitch,
    posed,
    rootFor: prepareCrawlRootForHips(body),
    tucks,
    placements: { left: place("left"), right: place("right") },
    footContacts: {
      left: prepareHumanFootOffset(body, "left", "mtp")(),
      right: prepareHumanFootOffset(body, "right", "mtp")(),
    },
    laid: prepareCrawlLaidPalms(body, forward),
  });
  const descent: ICrawlDescentInput = crawlDown({
    body,
    standing,
    entry: entry.pose,
    sit: KNEEL_PHASE_SECONDS.lower + KNEEL_PHASE_SECONDS.sit,
    kneeling: (posture, back, lean, hands) =>
      kneeling(posture, first, 0, back, lean, hands),
    pitch,
    tucks,
    hover: false,
    balanced: false,
  });
  const contacts: IAutoMovieMotionHumanContactWindow[] = crawlContacts({
    handsDown: descent.handsTime,
    kneesDown: descent.kneesTime,
    duration: descent.end,
    bear: false,
    support,
    swings: { leftHand: [], rightHand: [], leftKnee: [], rightKnee: [] },
  });
  const settled: IAutoMovieMotionHumanPosture =
    descent.write(standing, descent.end);
  const plan = prepareDryKneeSupport(context, {
    end: descent.end,
    posture: (time) =>
      time <= 0
        ? standing
        : time >= descent.end
          ? settled
          : descent.write(standing, time),
    contacts,
    events: [],
    base: { kind: "crouched" },
  });
  return prepareBasePhasePlan(
    planHumanAction(plan, context),
    [
      { time: start, source: 0 },
      { time: palms, source: descent.handsTime },
      { time: end, source: descent.end },
    ],
    phases.end,
    [
      { name: "palms", time: palms },
      { name: "down", time: end },
    ],
  );
}
