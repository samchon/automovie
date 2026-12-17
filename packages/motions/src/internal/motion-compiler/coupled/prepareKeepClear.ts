import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPartKeepClear,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionInfluence,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { HUMAN_FIT_VARIABLES_BODY } from "../../body-fit/variables/HUMAN_FIT_VARIABLES_BODY";
import { HUMAN_POSTURE_LIMBS } from "../../body-kinematics/HUMAN_POSTURE_LIMBS";
import { prepareDisplayHumanPosture } from "../../body-kinematics/prepareDisplayHumanPosture";
import { defaultsNumber } from "../../defaults/defaultsNumber";
import { prepareReadHumanStanceObservation } from "../../foot-support/prepareReadHumanStanceObservation";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { readHumanValidation } from "../../human-refusal-diagnostics/readHumanValidation";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import type { IHumanChangeKey } from "../../prepared-tracks/IHumanChangeKey";
import { prepareHumanChange } from "../../prepared-tracks/prepareHumanChange";
import { ORIGIN } from "../../reference-frames/ORIGIN";
import { humanBeneathPosed } from "../../reference-frames/humanBeneathPosed";
import { influenceKeyTimes } from "../../trunk-authoring/influenceKeyTimes";
import { refuseMotionTerm } from "../terms/refuseMotionTerm";
import type { IMotionGroupSolution } from "./IMotionGroupSolution";
import type { IMotionGroupTerm } from "./IMotionGroupTerm";
import { createHumanGroupMember } from "./createHumanGroupMember";
import { prepareKeepClearContacts } from "./prepareKeepClearContacts";
import { solveMotionGroup } from "./solveMotionGroup";

/**
 * Keep parts of the body off what the body passes.
 *
 * At each key the posture beneath stays if it already clears. Otherwise the
 * solve finds the least change that does: the clearance is a constraint
 * (`CollisionTermInfo`), each variable prefers its value beneath by squares of
 * weight 1 (`JointPosTermInfo` and its `JointPosEqCost`), and every foot that
 * bears the body holds its frame (`CartPoseTermInfo`), tesseract-robotics/
 * trajopt 23335de0, `trajopt/src/problem_description.cpp`.
 *
 * What moves are the joints from the pelvis to the parts. The pelvis and the
 * legs under it move as well while the feet alone bear the body. A limb on a
 * goal of its own does not move.
 *
 * @param context The performer, the scene and the parts prepared beneath.
 * @param phases The clock that names the passage's instants.
 * @param props The parts, what they pass, the gap and the passage.
 * @param path The operand's address, for the findings.
 * @returns The changing part, empty where the body clears already. A `reach`
 *   finding names every requirement still violated and by how much.
 */
export function prepareKeepClear<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  props: IAutoMovieMotionHumanPartKeepClear<Instant>["props"],
  path: string,
): IAutoMovieResult<
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionError,
  null
> {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const from: number = phases.time(props.start);
  const to: number = phases.time(props.end);
  if (to < from)
    return refuseHumanMotion(
      {
        performer: context.subject,
        kind: "parameter",
        axis: `${path}.props.end`,
        value: props.end,
        feasible: { kind: "range", minimum: from, maximum: null, unit: "s" },
        reason: `the passage ends at ${to.toFixed(3)} s, before it starts at ${from.toFixed(3)} s`,
        fix: "name a closing instant at or after the opening one",
      },
      context.offset + from,
    );
  for (const [field, metres] of [
    ["gap", props.gap],
    [
      "obstacle.opening.height",
      props.obstacle.type === "opening"
        ? props.obstacle.opening.height
        : undefined,
    ],
  ] as const) {
    if (metres === undefined) continue;
    const admitted: ReturnType<typeof admitHumanNumericRange> =
      admitHumanNumericRange(`${path}.props.${field}`, metres, {
        kind: "range",
        minimum: 0,
        maximum: Number.MAX_VALUE,
        unit: "m",
      });
    if (!admitted.success) return admitted;
  }
  const gap: IAutoMovieMotionHumanDefault.INumbered | undefined =
    props.gap === undefined
      ? defaultsNumber(context, {
          key:
            props.obstacle.type === "surface" ||
            props.obstacle.type === "opening"
              ? "duck.margin"
              : "clearance.margin",
        })
      : undefined;
  const margin: number = props.gap ?? gap!.value;
  const lead: IAutoMovieMotionHumanDefault.INumbered = defaultsNumber(context, {
    key: "duck.lead",
  });
  const influence: IAutoMovieMotionInfluence = prepareWindow(
    from,
    to,
    phases.end,
    lead.value,
  );

  const bones: readonly AutoMovieHumanoidBone[] = [
    ...new Set(
      props.regions.map(
        (region: AutoMovieHumanoidRegion): AutoMovieHumanoidBone =>
          body.surfaces.regions[region].bone,
      ),
    ),
  ];
  const moved: ReadonlySet<AutoMovieHumanoidBone> = new Set(
    bones.flatMap(
      (bone: AutoMovieHumanoidBone): readonly AutoMovieHumanoidBone[] =>
        readAncestors(body, bone),
    ),
  );
  const observe: ReturnType<typeof prepareReadHumanStanceObservation> =
    prepareReadHumanStanceObservation(context, phases.end);
  const display: ReturnType<typeof prepareDisplayHumanPosture> =
    prepareDisplayHumanPosture(body);
  const closest: ReturnType<typeof prepareKeepClearContacts> =
    prepareKeepClearContacts(context, bones, props.obstacle);

  const keys: IHumanChangeKey[] = [];
  const warnings: IAutoMovieMotionError[] = [];
  let changes: boolean = false;
  for (const { type, time } of influenceKeyTimes(influence, true)) {
    const observed: ReturnType<typeof observe> = observe(time);
    warnings.push(...(observed.warnings ?? []));
    if (!observed.success) return withContactWarnings(observed, { warnings });
    const beneath: IAutoMovieMotionHumanPosture = observed.value;
    const still: IHumanChangeKey = { type, time, beneath, changed: beneath };
    // The change is nothing where its ramps open and close.
    if (
      time < influence.start + influence.rise ||
      time > influence.end - influence.fall
    ) {
      keys.push(still);
      continue;
    }
    const read: ReturnType<typeof closest> = closest(time);
    warnings.push(...(read.warnings ?? []));
    if (!read.success) return withContactWarnings(read, { warnings });

    const shown: IAutoMovieMotionHumanPosture = humanBeneathPosed(
      display(beneath),
      beneath,
    );
    const limbs: readonly AutoMovieHumanLimb[] = HUMAN_POSTURE_LIMBS.filter(
      (limb: AutoMovieHumanLimb): boolean => beneath.limbs[limb] !== undefined,
    );
    const held: ReadonlySet<AutoMovieHumanoidBone> = new Set(
      limbs.flatMap(
        (limb: AutoMovieHumanLimb): readonly AutoMovieHumanoidBone[] =>
          readLimbBones(limb),
      ),
    );
    const feet: readonly AutoMovieHumanoidBone[] = standsOnFeet(
      context,
      time,
      phases.end,
    )
      ? limbs.flatMap((limb: AutoMovieHumanLimb): AutoMovieHumanoidBone[] =>
          limb === "leftLeg"
            ? ["leftFoot"]
            : limb === "rightLeg"
              ? ["rightFoot"]
              : [],
        )
      : [];
    const legs: ReadonlySet<AutoMovieHumanoidBone> = new Set(
      feet.flatMap(
        (foot: AutoMovieHumanoidBone): readonly AutoMovieHumanoidBone[] =>
          readAncestors(body, foot),
      ),
    );
    // The pelvis moves without turning. Between two keys its hips then travel a
    // straight line, and what an ankle's leg reaches is convex, so a leg that
    // closes at both keys closes between them.
    const variables: readonly IAutoMovieMotionHumanJacobian.IVariable[] =
      HUMAN_FIT_VARIABLES_BODY.filter(
        (variable: IAutoMovieMotionHumanJacobian.IVariable): boolean =>
          variable.kind === "angle"
            ? legs.has(variable.bone) ||
              (moved.has(variable.bone) && !held.has(variable.bone))
            : variable.kind === "place" && feet.length !== 0,
      );
    const { member, start, write }: ReturnType<typeof createHumanGroupMember> =
      createHumanGroupMember(body, shown, variables);
    const placed: ReturnType<typeof member.place> = member.place(start);
    const lacking: number = read
      .value(placed)
      .reduce(
        (sum: number, { distance }: IMotionGroupTerm.IContact): number =>
          sum + Math.max(0, margin - distance),
        0,
      );
    if (lacking === 0) {
      keys.push(still);
      continue;
    }
    const kept: readonly AutoMovieHumanoidBone[] = bones.filter(
      (bone: AutoMovieHumanoidBone): boolean => held.has(bone),
    );
    if (kept.length !== 0)
      return withContactWarnings(
        refuseHumanMotion(
          {
            performer: context.subject,
            kind: "channel",
            axis: `${path}.props.regions`,
            value: kept,
            reason: `a goal of its own places ${kept.join(", ")}`,
            fix: "move that goal clear of the obstacle",
          },
          context.offset + time,
        ),
        { warnings },
      );
    const solved: IMotionGroupSolution = solveMotionGroup({
      members: [member],
      start: [[start]],
      terms: [
        {
          type: "clear",
          path: `${path}.props.obstacle`,
          first: 0,
          last: 0,
          margin,
          closest: ([only]): readonly IMotionGroupTerm.IContact[] =>
            read.value(only!),
        },
        ...feet.map((foot: AutoMovieHumanoidBone): IMotionGroupTerm.IPose => {
          const goal: IAutoMovieRigidTransform = placed.frame(foot);
          return {
            type: "pose",
            role: "constraint",
            path: `entry.feet.${foot}`,
            first: 0,
            last: 0,
            source: { type: "link", member: 0, link: foot, offset: ORIGIN },
            target: { type: "given", at: () => goal },
            weights: [1, 1, 1, 1, 1, 1],
          };
        }),
        {
          type: "prefer",
          path,
          first: 0,
          last: 0,
          quantity: "value",
          member: 0,
          targets: start.map((target: number, variable: number) => ({
            variable,
            target,
            weight: 1,
          })),
        },
      ],
    });
    if (solved.violations.length !== 0)
      return withContactWarnings(
        refuseMotionTerm({
          type: "coupled",
          path,
          second: context.offset + time,
          violations: solved.violations,
        }),
        { warnings },
      );
    changes = true;
    const { root, joints }: IAutoMovieMotionHumanPosture = write(
      solved.values[0]![0]!,
    );
    // The change is measured from the displayed angles. A held leg keeps its
    // goal, which closes it under the moved pelvis.
    keys.push({
      type,
      time,
      beneath: { ...beneath, joints: shown.joints },
      changed: {
        ...beneath,
        root,
        joints: {
          ...shown.joints,
          ...Object.fromEntries(
            Object.entries(joints).filter(
              ([bone]): boolean => !held.has(bone as AutoMovieHumanoidBone),
            ),
          ),
        },
      },
    });
  }
  const defaults: readonly IAutoMovieMotionHumanDefault.IUse[] = [
    ...(gap === undefined ? [] : [gap.use]),
    lead.use,
  ];
  return withContactWarnings(
    readHumanValidation(
      context,
      (): IAutoMovieMotionHumanPreparedPart =>
        prepareHumanPart({
          tracks: changes
            ? prepareHumanChange(context, keys, influence.start, influence.end)
            : [],
          defaults,
        }),
      influence.start,
    ),
    { warnings },
  );
}

/**
 * The passage with the lead it takes to move into and out of the change,
 * within the action. Where the action leaves less, the ramps share it.
 */
function prepareWindow(
  from: number,
  to: number,
  last: number,
  lead: number,
): IAutoMovieMotionInfluence {
  const start: number = Math.max(0, from - lead);
  const end: number = Math.min(last, to + lead);
  const ramp: number = Math.min(lead, (end - start) / 2);
  return { start, end, rise: ramp, fall: ramp, peak: 1 };
}

/** Whether nothing but the feet bears the body at a second. */
function standsOnFeet(
  context: IAutoMovieMotionHumanActionContext,
  time: number,
  end: number,
): boolean {
  const contacts: readonly IAutoMovieMotionHumanPreparedContact[] = (
    context.beneath ?? []
  ).flatMap(
    ({
      contacts,
    }: IAutoMovieMotionHumanPreparedPart): readonly IAutoMovieMotionHumanPreparedContact[] =>
      contacts,
  );
  const open: readonly Pick<
    IAutoMovieMotionHumanContactWindow,
    "part" | "kind"
  >[] =
    contacts.length === 0
      ? context.entry.supports
      : contacts.filter(
          ({ start, end: close }: IAutoMovieMotionHumanPreparedContact) =>
            start * end <= time && time <= close * end,
        );
  const bearing: typeof open = open.filter(
    ({ kind }): boolean => kind !== "grip" && kind !== "strike",
  );
  return (
    bearing.length !== 0 &&
    bearing.every(
      ({ part }): boolean => part === "leftFoot" || part === "rightFoot",
    )
  );
}

/** A bone and every bone that carries it. */
function readAncestors(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): readonly AutoMovieHumanoidBone[] {
  const parent: AutoMovieHumanoidBone | null =
    body.bones[AutoMovieCoreBoneIndex[bone]]?.parent ?? null;
  return parent === null ? [bone] : [bone, ...readAncestors(body, parent)];
}

/** The bones a limb's goal places. */
function readLimbBones(
  limb: AutoMovieHumanLimb,
): readonly AutoMovieHumanoidBone[] {
  switch (limb) {
    case "leftArm":
      return ["leftUpperArm", "leftLowerArm", "leftHand"];
    case "rightArm":
      return ["rightUpperArm", "rightLowerArm", "rightHand"];
    case "leftLeg":
      return ["leftUpperLeg", "leftLowerLeg", "leftFoot"];
    case "rightLeg":
      return ["rightUpperLeg", "rightLowerLeg", "rightFoot"];
  }
}
