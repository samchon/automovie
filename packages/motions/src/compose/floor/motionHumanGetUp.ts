import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_BONES_TOES } from "../../posture/internal/HUMAN_BONES_TOES";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { standQuietKey } from "../locomotion/standQuietKey";
import { floorEntry } from "./floorEntry";
import { getUpPoses } from "./getUpPoses";
import { planSupport } from "../locomotion/support";
import { lieDownPoses } from "./lieDownPoses";
import type { IHumanPlan } from "../prepared/IHumanPlan";
import { planHumanAction } from "../prepared/planHumanAction";

/** Refuse entries that already stand, sit on a seat, hang or lean. */
export function requireFloorRiseEntry(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanBase.Kind {
  const kind: IAutoMovieMotionHumanBase.Kind = context.entry.base.kind;
  if (kind !== "standing" && kind !== "seated" && kind !== "hanging" && kind !== "leaning")
    return kind;
  throw new AutoMovieMotionHumanRefusal({
    kind: "base",
    axis: "base",
    value: kind,
    feasible: {
      kind: "alternatives",
      values: ["lying", "kneeling", "crouched"],
    },
    reason: `getUp rises from the floor, and the body is ${kind} where it starts`,
    fix:
      kind === "seated"
        ? "rise from a seat with rise"
        : "lie down, kneel or crawl before it, or leave it out",
  });
}

/*
 * The base plan of a rise from the floor (`AutoMovieMotionHumanBase.getUp`):
 * the route's stances as stances of the support planner (`support`), each
 * resting on the parts its posture bears on (`BEARS`), keyed by its posture
 * (`getUpPoses.POSES`, the quiet stance for `stood`) and lasting from the
 * instant before it to its own.
 *
 * Each stance's key is solved by the whole-body fit nearest its posture with
 * those parts on the floor and the centre of mass over them; a new support is
 * placed before an old one lets go, the body is carried between keys about a
 * support both hold and rests on the floor by its colliders at every instant.
 * The first stance leaves from the posture the entry displays. A rise from the
 * back that rolls over to the front turns half about the vertical, so the
 * head stays where it lay; a rise through the squat sets the feet down at the
 * sitting key's centre with the quiet stance's separation; the leading foot
 * steps into the half kneel and the trailing foot steps up beside it.
 * Parameter context: The occurrence's context.
 * Parameter props: The phases, the start, the route and the leading foot.
 * Returns: The base plan, ending standing.
 * `base` when the body already stands, sits on a seat or hangs; `parameter`
 * on `route` for an empty route or one not ending standing; and what the
 * support planner refuses.
 */
export function motionHumanGetUp<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IGetUp<Instant>,
): IHumanPlan {
  const kind: IAutoMovieMotionHumanBase.Kind = requireFloorRiseEntry(context);
  const route: readonly IAutoMovieMotionHumanBase.IRiseStage<Instant>[] =
    props.route;
  if (route.at(-1)?.stage !== "stood")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "route",
      value: route.at(-1)?.stage ?? "empty",
      feasible: null,
      reason: "a rise from the floor ends standing",
      fix: "end the route with the stood stance",
    });
  const entered: IAutoMovieMotionHumanPosture = floorEntry.displayed(context);
  // On the back the chest faces up.
  const supine: boolean =
    kind === "lying" &&
    AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading(entered),
      FORWARD,
    ).y > 0;
  // The route's stages read once, where they enter.
  let prone: boolean = false;
  let squat: boolean = false;
  for (const s of route) {
    if (s.stage === "prone") prone = true;
    if (s.stage === "squat") squat = true;
  }
  const rolls: boolean = supine && prone;
  const lead: AutoMovieHumanSide = props.lead ?? "right";
  const trail: AutoMovieHumanSide = lead === "right" ? "left" : "right";
  const stood: IAutoMovieMotionHumanLieDown.IPose = standQuietKey(context.body);
  const floorFeet: FootTargets = squat
    ? prepareSymmetricFeet(context.body)(entered, stood)
    : {};
  const clock = props.phases;
  const opening: number = clock.time(props.start);
  // Each arrival's time, its name resolved once.
  const arrivals: number[] = route.map(
    (s: IAutoMovieMotionHumanBase.IRiseStage<Instant>): number =>
      clock.time(s.time),
  );
  const stances: IAutoMovieMotionHumanSupport.IStance[] = route.map(
    (
      s: IAutoMovieMotionHumanBase.IRiseStage<Instant>,
      i: number,
    ): IAutoMovieMotionHumanSupport.IStance => {
      const seconds: number =
        arrivals[i]! - (i === 0 ? opening : arrivals[i - 1]!);
      if (s.stage === "palmsDown") {
        // The palms take the upper body's weight before the trunk leaves the
        // floor for the hand-and-knee stance (VanSant 1988).
        return {
          contacts: [
            { part: "front", kind: "bear" },
            { part: "leftHand", kind: "bear" },
            { part: "rightHand", kind: "bear" },
          ],
          duration: seconds,
          prefer: PUSH,
          turn: rolls ? 180 : 0,
          event: s.time,
        };
      }
      const stage: Exclude<IAutoMovieMotionHumanBase.RiseStage, "palmsDown"> =
        s.stage;
      return {
        contacts: BEARS[stage].map(
          (part: Bearing): IAutoMovieMotionHumanSupport.IContact => ({
            part:
              part === "lead"
                ? `${lead}Foot`
                : part === "trail"
                  ? `${trail}Knee`
                  : part,
            kind: "bear",
            ...(part === "leftFoot"
              ? floorFeet.left
              : part === "rightFoot"
                ? floorFeet.right
                : {}),
            ...((stage === "halfKneel" && part === `${lead}Foot`) ||
            (stage === "stood" &&
              route[i - 1]?.stage === "halfKneel" &&
              part === `${trail}Foot`)
              ? { step: true }
              : {}),
          }),
        ),
        duration: seconds,
        prefer:
          stage === "stood"
            ? stood
            : stage === "halfKneel"
              ? getUpPoses.halfKneeling(lead)
              : getUpPoses.POSES[stage],
        turn: rolls ? 180 : 0,
        event: s.time,
      };
    },
  );
  const planned: IAutoMovieMotionHumanActionPlan = planSupport({
    ...context,
    params: { stances },
  });
  return planHumanAction(
    { ...planned, events: [], base: { kind: "standing" } },
    context,
  );
}

/*
 * The chest's outward axis in the body's rest frame.
 */
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/*
 * A part a stance bears on: a support part, or the leading foot or trailing
 * knee of a half kneel.
 */
type Bearing = IAutoMovieMotionHumanSupport.Part | "lead" | "trail";

/*
 * What each stance bears on (VanSant 1988's regions): the seat, the heels and
 * both hands pushing while sitting up, the feet in the squat and standing, the
 * front lying prone, the hands, knees and toes on the hands and knees, and the
 * trailing knee with both feet in the half kneel.
 */
const BEARS: Readonly<
  Record<
    Exclude<IAutoMovieMotionHumanBase.RiseStage, "palmsDown">,
    readonly Bearing[]
  >
> = {
  sit: ["seat", "leftFoot", "rightFoot", "leftHand", "rightHand"],
  squat: ["leftFoot", "rightFoot"],
  prone: ["front"],
  quadruped: [
    "leftHand",
    "rightHand",
    "leftKnee",
    "rightKnee",
    "leftFoot",
    "rightFoot",
  ],
  halfKneel: ["trail", "leftFoot", "rightFoot"],
  stood: ["leftFoot", "rightFoot"],
};

/*
 * The prone key with both elbows near right angles as the palms take the
 * press.
 */
const PUSH: IAutoMovieMotionHumanLieDown.IPose = {
  ...lieDownPoses.POSES.prone,
  joints: {
    ...lieDownPoses.POSES.prone.joints,
    leftLowerArm: [90, 0, 0],
    rightLowerArm: [90, 0, 0],
  },
};

/*
 * The new supports established before the symmetric crouch.
 */
type FootTargets = Partial<Record<AutoMovieHumanSide, IFootTarget>>;

/*
 * A newly placed foot's fixed world target.
 */
interface IFootTarget {
  target: IAutoMovieMotionTarget;
}

/*
 * Place the feet at the sitting key's centre with the quiet stance's
 * separation; the same two contacts persist through the squat and the stand.
 */
function prepareSymmetricFeet(
  body: IAutoMovieMotionHumanBody,
): (
  entry: IAutoMovieMotionHumanPosture,
  stood: IAutoMovieMotionHumanLieDown.IPose,
) => FootTargets {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const toes: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    HUMAN_BONES_TOES,
  );
  return (
    entry: IAutoMovieMotionHumanPosture,
    stood: IAutoMovieMotionHumanLieDown.IPose,
  ): FootTargets => {
    const sitting = toes(
      resolve({
        ...entry,
        ...getUpPoses.POSES.sit,
        limbs: {},
      }).pose,
    );
    const standing = toes(resolve({ ...entry, ...stood, limbs: {} }).pose);
    const centre = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(
        sitting[AutoMovieEngineBoneIndex.leftToes]!.worldPosition,
        sitting[AutoMovieEngineBoneIndex.rightToes]!.worldPosition,
      ),
      0.5,
    );
    const across = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(
        standing[AutoMovieEngineBoneIndex.leftToes]!.worldPosition,
        standing[AutoMovieEngineBoneIndex.rightToes]!.worldPosition,
      ),
      0.5,
    );
    return {
      left: {
        target: {
          kind: "point",
          at: { ...AutoMovieEngineVector3.add(centre, across), y: 0 },
          frame: "world",
        },
      },
      right: {
        target: {
          kind: "point",
          at: { ...AutoMovieEngineVector3.subtract(centre, across), y: 0 },
          frame: "world",
        },
      },
    };
  };
}
