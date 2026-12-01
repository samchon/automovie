import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSurface,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { HumanSurfaceBoardContact } from "./HumanSurfaceBoardContact";
import { HumanSurfaceBoardData } from "./HumanSurfaceBoardData";
import { PrepareSurfboardPhraseData } from "./PrepareSurfboardPhraseData";
import { prepareSurfboardPosture } from "./prepareSurfboardPosture";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { LIE_DOWN_POSES_POSES } from "../../compose/floor/lieDownPoses";

/*
 * Mount a staged surfboard, paddle and transfer from the palms to the feet.
 * Borgonovo-Santos et al. identify overlapping and unsupported hand-to-foot
 * transfers as distinct patterns, and measure push and reaching phases
 * separately. https://pmc.ncbi.nlm.nih.gov/articles/PMC7961430/
 * Parameter context: The floating entry and the animated surfboard.
 * Returns: A carried pose with the selected palm, free and foot phases.
 * For missing board geometry or an inadmissible water
 * entry.
 */
export function prepareSurfboardPhrase(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSurface.ISurfboardPhraseParams>,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, params }: typeof context = context;
  const duration: number = AutoMovieMotionHumanRefusal.Bound.above(
    "duration",
    params.duration,
    0,
    "s",
  );
  const lead: AutoMovieHumanSide = params.lead;
  const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const water: number = params.water ?? 0;
  if (
    (lead !== "left" && lead !== "right") ||
    (params.transfer !== "overlap" && params.transfer !== "flight")
  )
    HumanSurfaceBoardContact.refuseBoard(
      params.on,
      "a water elevation and a valid stance transfer are required",
    );
  const board: HumanSurfaceBoardContact.IDeck = HumanSurfaceBoardContact.deck(
    context,
    params.on,
  );
  const phases: typeof HumanSurfaceBoardData.SURFBOARD =
    HumanSurfaceBoardData.SURFBOARD;
  function at(share: number): IAutoMovieRigidTransform {
    return board.at(share * duration);
  }
  const prone: IAutoMovieVector3 = board.site("prone", "surface");
  const front: IAutoMovieVector3 = board.site("frontStance", "surface");
  const rear: IAutoMovieVector3 = board.site("rearStance", "surface");
  const palms: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: board.site("leftPalm", "surface"),
    right: board.site("rightPalm", "surface"),
  };
  board.plant(prone, "prone");
  board.plant(front, "frontStance");
  board.plant(rear, "rearStance");
  for (const side of PrepareSurfboardPhraseData.SIDES)
    board.plant(palms[side], side + "Palm");

  const hips: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const leg: number = body.measure.thigh + body.measure.shank;
  const start: IAutoMovieMotionHumanPosture = entry.posture;
  const origin: IAutoMovieRigidTransform = at(0);
  const entryHip: IAutoMovieVector3 = body.poseResolution.resolveMap(
    entry.pose,
  )[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const localHip: IAutoMovieVector3 = HumanSurfaceBoardContact.local(
    origin,
    entryHip,
  );
  if (
    start.pitch < PrepareSurfboardPhraseData.PRONE_ENTRY_PITCH ||
    Math.abs(entryHip.y - water) >
      PrepareSurfboardPhraseData.PRONE_ENTRY_DEPTH * leg ||
    AutoMovieEngineVector3.distance(localHip, prone) > leg
  )
    HumanSurfaceBoardContact.refuseBoard(
      params.on,
      "start prone in the water within one leg length of the board",
    );
  const deckAtMount: number = HumanSurfaceBoardContact.world(
    at(phases.mount),
    prone,
  ).y;
  if (
    deckAtMount < water - HumanSurfaceBoardContact.GAP ||
    deckAtMount > water + PrepareSurfboardPhraseData.MOUNT_REACH * leg
  )
    HumanSurfaceBoardContact.refuseBoard(
      params.on,
      "the deck at mount is outside the water-entry reach",
    );

  const firstFoot: number =
    params.transfer === "overlap" ? phases.overlap : phases.flight;
  const sternum: typeof body.surfaces.regions.sternum =
    body.surfaces.regions.sternum;
  const pronePose: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 180,
    pitch: PrepareSurfboardPhraseData.PRONE_PITCH,
    roll: 0,
    joints: LIE_DOWN_POSES_POSES.prone.joints,
    limbs: {},
  };
  const proneBones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    resolveHumanPosture(body, pronePose).pose,
  );
  const proneTurn: IAutoMovieQuaternion = humanPostureHeading(pronePose);
  const inverseProne: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.inverse(proneTurn);
  const proneHeight: number =
    AutoMovieEngineQuaternion.rotateVector(proneTurn, hips).y -
    AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
      sternum,
      proneBones[AutoMovieEngineBoneIndex[sternum.bone]]!,
    ).point.y;
  const stanceMid: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
    front,
    rear,
    0.5,
  );
  const entryJoints: readonly AutoMovieHumanoidBone[] = Object.keys({
    ...start.joints,
    ...pronePose.joints,
  }) as AutoMovieHumanoidBone[];
  const leadFoot: IAutoMovieMotionHumanContactWindow["part"] =
    lead === "left" ? "leftFoot" : "rightFoot";
  const trailFoot: IAutoMovieMotionHumanContactWindow["part"] =
    trail === "left" ? "leftFoot" : "rightFoot";
  const support: IAutoMovieMotionHumanContactWindow.ISupport = {
    kind: "prop",
    subject: params.on,
  };
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    {
      ...HumanSurfaceBoardContact.plant(
        "back",
        phases.mount,
        phases.paddleEnd,
        support,
        "lie",
      ),
      region: "sternum",
    },
    {
      ...HumanSurfaceBoardContact.plant(
        "leftHand",
        phases.palms,
        phases.release,
        support,
        "bear",
      ),
      region: "palmLeft",
    },
    {
      ...HumanSurfaceBoardContact.plant(
        "rightHand",
        phases.palms,
        phases.release,
        support,
        "bear",
      ),
      region: "palmRight",
    },
    HumanSurfaceBoardContact.plant(leadFoot, firstFoot, 1, support),
    HumanSurfaceBoardContact.plant(trailFoot, phases.feet, 1, support),
  ];

  const posture: (seconds: number) => IAutoMovieMotionHumanPosture =
    prepareSurfboardPosture({
      body,
      board,
      duration,
      at,
      phases,
      lead,
      firstFoot,
      start,
      pronePose,
      proneBones,
      proneHeight,
      inverseProne,
      entryHip,
      entryJoints,
      hips,
      leg,
      prone,
      front,
      rear,
      stanceMid,
      palms,
      SIDES: PrepareSurfboardPhraseData.SIDES,
    });
  return {
    duration,
    events: [
      { name: "mount", share: phases.mount },
      { name: "paddleEnd", share: phases.paddleEnd },
      { name: "palms", share: phases.palms },
      { name: "release", share: phases.release },
      { name: "firstFoot", share: firstFoot },
      { name: "feet", share: phases.feet },
      { name: "settle", share: phases.settle },
    ].sort(
      (a: IAutoMovieMotionEvent, b: IAutoMovieMotionEvent): number =>
        a.share - b.share,
    ),
    contacts,
    physicalWindow: null,
    posture,
  };
}
