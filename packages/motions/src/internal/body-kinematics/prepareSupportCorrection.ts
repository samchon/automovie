import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHullEdge,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HUMAN_FIT_VARIABLES_BODY } from "../body-fit/variables/HUMAN_FIT_VARIABLES_BODY";
import type { IHumanPoseBones } from "./IHumanPoseBones";
import { humanFootBones } from "../foot-support/humanFootBones";
import { humanSupportPatchFrame } from "../seeded-variation/humanSupportPatchFrame";
import { prepareHumanBodyFitFit } from "../body-fit/prepareHumanBodyFitFit";
import { prepareHumanSupportPatch } from "../support-balance-audit/prepareHumanSupportPatch";
import { prepareHumanSupportPatchPoint } from "../seeded-variation/prepareHumanSupportPatchPoint";
import { preparePoseBones } from "./preparePoseBones";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";
import { prepareIntersects } from "../law/human-physics/prepareIntersects";
import { prepareWeightAt } from "../law/human-physics/prepareWeightAt";
import { unsupported as humanPhysicsUnsupported } from "../law/human-physics/unsupported";
import { BEARING as HUMAN_CONTACT_WINDOW_BEARING } from "../mobility-aids/crutches/human-contact-window/BEARING";

/**
 * Fit the requested mass displacement while preserving a support key's active
 * anchors. Only an unsupported centre starts a constrained fit. The selected
 * hips or lumbar variables and the joints of limbs pinned to their places are
 * the movable coordinates.
 */
export function prepareSupportCorrection(
  body: IAutoMovieMotionHumanBody,
  window: NonNullable<IAutoMovieMotionHumanBalance.Window>,
  plan: Pick<IAutoMovieMotionHumanActionPlan, "end"> &
    Pick<IAutoMovieMotionHumanActionPlan, "contacts">,
  pins: readonly AutoMovieHumanoidBone[] = [],
): IAutoMovieMotionHumanPrimitive["write"] {
  const intersects: ReturnType<typeof prepareIntersects> =
    prepareIntersects(window);
  const relevant: readonly IContact[] = plan.contacts
    .filter((c) => intersects(c.start * plan.end, c.end * plan.end))
    .map((c) => prepareContact(body, window, c));
  const held: readonly IPin[] = pins.map(preparePin);
  const frames: IHumanPoseBones = preparePoseBones(body, [
    ...humanFootBones(body),
    ...pins,
    ...body.massModel.segments.map((s) => s.bone),
    ...relevant.map(({ frame }: IContact) => frame.bone),
  ]);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const weightAt: (t: number) => number =
    prepareWeightAt(window);
  const centreOf: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 =
    AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(
      body.massModel,
    );
  const phaseAt: (ratio: number) => IPhase | undefined = preparePhases(
    body,
    window,
    relevant,
    held,
  );
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    AutoMovieEngineMath.prepareConvexHull2D();
  return (posture, t, _before) => {
    const weight: number = weightAt(t);
    if (weight === 0) return posture;
    const ratio: number = t / plan.end;
    const phase: IPhase | undefined = phaseAt(ratio);
    if (phase === undefined) return posture;
    const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
      resolve(posture);
    const bones: IAutoMovieResolvedBones = frames(solved.pose);
    const hull: IAutoMovieVector3[] = hullOf(
      phase.bearing.flatMap(({ patch }: IContact): IAutoMovieVector3[] =>
        patch(bones),
      ),
    );
    if (hull.length === 0) return posture;
    const centre: IAutoMovieVector3 = centreOf(bones);
    if (
      hull.length >= 3 &&
      AutoMovieEngineMath.preparePointInHull(hull)(centre)
    )
      return posture;
    const edge: IAutoMovieHullEdge =
      AutoMovieEngineMath.prepareNearestHullEdge(hull)(centre);
    const target: IAutoMovieVector3 =
      AutoMovieEngineMath.prepareClosestPointOnSegmentXZ(
        edge.start,
        edge.end,
      )(centre);
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const joint of solved.pose.joints)
      joints[joint.bone] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
    const fitted: IAutoMovieMotionHumanBodyFitTypes.IResult =
      phase.fit({
        posture: { ...posture, joints, limbs: {} },
        targets: [
          ...phase.active.map(({ target }: IContact) => target(bones)),
          ...held.map(({ target }: IPin) => target(bones)),
        ],
        centre: {
          point: AutoMovieEngineVector3.prepareLerp(centre, target)(weight),
          axes: [
            { type: "axis", axis: "x" },
            { type: "axis", axis: "z" },
          ],
        },
      });
    if (!fitted.feasible)
      humanPhysicsUnsupported(
        window.by,
        "the requested mass displacement cannot retain the active support contacts and joint limits",
      );
    return fitted.posture;
  };
}

interface IPhase {
  active: readonly IContact[];
  bearing: readonly IContact[];
  fit: ReturnType<typeof prepareHumanBodyFitFit>;
}

/**
 * Lay the half-open contact phases in normalized plan time. A phase with the
 * same ordered set of coordinates reads the same prepared fitter. Its
 * posture, centre and anchor goals still come from the sampled pose.
 */
function preparePhases(
  body: IAutoMovieMotionHumanBody,
  window: NonNullable<IAutoMovieMotionHumanBalance.Window>,
  contacts: readonly IContact[],
  pins: readonly IPin[],
): (ratio: number) => IPhase | undefined {
  const boundaries: readonly number[] = Array.from(
    new Set(
      contacts.flatMap(({ contact }: IContact): number[] =>
        contact.end >= 1 ? [contact.start] : [contact.start, contact.end],
      ),
    ),
  ).sort((a, b) => a - b);
  const movable: readonly IMovable[] = movables(window, contacts, pins);
  const fitters = new Map<bigint, ReturnType<typeof prepareHumanBodyFitFit>>();
  const phases: readonly (IPhase | undefined)[] = boundaries.map(
    (ratio): IPhase | undefined => {
      const active: readonly IContact[] = contacts.filter(
        ({ open }: IContact): boolean => open(ratio),
      );
      const bearing: readonly IContact[] = active.filter(
        ({ bears }: IContact): boolean => bears,
      );
      if (bearing.length === 0) return undefined;
      const variables: IAutoMovieMotionHumanJacobian.IVariable[] = [];
      let coordinates: bigint = 0n;
      for (const [index, { variable, open }] of movable.entries())
        if (open(ratio)) {
          variables.push(variable);
          coordinates |= 1n << BigInt(index);
        }
      let fit: ReturnType<typeof prepareHumanBodyFitFit> | undefined =
        fitters.get(coordinates);
      if (fit === undefined) {
        fit = prepareHumanBodyFitFit({ body, variables });
        fitters.set(coordinates, fit);
      }
      return { active, bearing, fit };
    },
  );
  const after: (ratio: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      boundaries.length,
      (index: number): number => boundaries[index]!,
    );
  return (ratio) => phases[after(ratio) - 1];
}

/**
 * A contact window of the correction: whether it lasts at a ratio of the plan,
 * whether it bears, the bones of the limb it lets move and its target on posed
 * bones.
 */
interface IContact {
  contact: IAutoMovieMotionHumanContactWindow;
  patch: ReturnType<typeof prepareHumanSupportPatch>;
  open: (ratio: number) => boolean;
  bears: boolean;
  frame: IAutoMovieHumanoidSurfaces.IFrame;
  limb: readonly AutoMovieHumanoidBone[];
  target: (
    bones: IAutoMovieResolvedBones,
  ) => IAutoMovieMotionHumanBodyFitTypes.ITarget;
}

/**
 * A variable the correction may move, and whether it may at a ratio of the
 * plan.
 */
interface IMovable {
  variable: IAutoMovieMotionHumanJacobian.IVariable;
  open: (ratio: number) => boolean;
}

/**
 * The selected lumbar joint or the pelvis's place and the pinned limbs' joints,
 * always, and those of each contact's limb while it lasts.
 */
function movables(
  window: NonNullable<IAutoMovieMotionHumanBalance.Window>,
  contacts: readonly IContact[],
  pins: readonly IPin[],
): IMovable[] {
  return HUMAN_FIT_VARIABLES_BODY.flatMap(
    (variable: IAutoMovieMotionHumanJacobian.IVariable): IMovable[] => {
      if (variable.kind !== "angle")
        return variable.kind === "place" && window.by === "hips"
          ? [{ variable, open: () => true }]
          : [];
      const { bone: moved }: typeof variable = variable;
      function within(limb: readonly AutoMovieHumanoidBone[]): boolean {
        return limb.some(
          (bone: AutoMovieHumanoidBone): boolean => bone === moved,
        );
      }
      if (
        (window.by === "trunk" && moved === "spine") ||
        pins.some(({ limb }: IPin): boolean => within(limb))
      )
        return [{ variable, open: () => true }];
      const moving: readonly IContact[] = contacts.filter(
        ({ limb }: IContact): boolean => within(limb),
      );
      return moving.length === 0
        ? []
        : [
            {
              variable,
              open: (ratio) =>
                moving.some(({ open }: IContact): boolean => open(ratio)),
            },
          ];
    },
  );
}

function prepareContact(
  body: IAutoMovieMotionHumanBody,
  window: NonNullable<IAutoMovieMotionHumanBalance.Window>,
  contact: IAutoMovieMotionHumanContactWindow,
): IContact {
  const frame: IAutoMovieHumanoidSurfaces.IFrame = humanSupportPatchFrame(
    body,
    contact,
  );
  const index: number = AutoMovieEngineBoneIndex[frame.bone];
  const goal: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 =
    prepareHumanSupportPatchPoint(body, contact);
  const left: boolean = contact.part.startsWith("left");
  const sided: boolean = left || contact.part.startsWith("right");
  const arm: boolean =
    contact.part.endsWith("Hand") || contact.part.endsWith("Arm");
  const limb: readonly AutoMovieHumanoidBone[] = !sided
    ? []
    : arm
      ? left
        ? ["leftUpperArm", "leftLowerArm", "leftHand"]
        : ["rightUpperArm", "rightLowerArm", "rightHand"]
      : window.by === "hips"
        ? left
          ? ["leftUpperLeg", "leftLowerLeg", "leftFoot", "leftToes"]
          : ["rightUpperLeg", "rightLowerLeg", "rightFoot", "rightToes"]
        : [];
  return {
    contact,
    patch: prepareHumanSupportPatch(body, contact),
    open:
      contact.end >= 1
        ? (ratio) => contact.start <= ratio
        : (ratio) => contact.start <= ratio && ratio < contact.end,
    bears:
      contact.load !== 0 &&
      (contact.load !== undefined ||
        HUMAN_CONTACT_WINDOW_BEARING.some(
          (kind: IAutoMovieMotionHumanContactWindow["kind"]): boolean =>
            kind === contact.kind,
        )),
    frame,
    limb,
    target:
      contact.part.endsWith("Foot") || contact.part.endsWith("Hand")
        ? (bones) => ({
            bone: frame.bone,
            point: frame.point,
            goal: goal(bones),
            rotation: bones[index]!.worldRotation,
          })
        : (bones) => ({
            bone: frame.bone,
            point: frame.point,
            goal: goal(bones),
          }),
  };
}

/**
 * A bone kept where it is: the bones of its leg that move and its target on posed
 * bones.
 */
interface IPin {
  limb: readonly AutoMovieHumanoidBone[];
  target: (
    bones: IAutoMovieResolvedBones,
  ) => IAutoMovieMotionHumanBodyFitTypes.ITarget;
}

function preparePin(bone: AutoMovieHumanoidBone): IPin {
  const index: number = AutoMovieEngineBoneIndex[bone];
  return {
    limb:
      bone === "leftLowerLeg"
        ? ["leftUpperLeg", "leftLowerLeg"]
        : bone === "rightLowerLeg"
          ? ["rightUpperLeg", "rightLowerLeg"]
          : [],
    target: (bones) => ({ bone, goal: bones[index]!.worldPosition }),
  };
}
