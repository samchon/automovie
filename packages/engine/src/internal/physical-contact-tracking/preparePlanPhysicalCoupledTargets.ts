import type {
  IAutoMovieLinearizePhysicalTargetRows,
  IAutoMoviePhysicalContactBinding,
  IAutoMoviePhysicalCoupledTargetFit,
  IAutoMoviePhysicalCoupledTargetFitRefused,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMoviePhysicalPointBound,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSimulationInput,
  IAutoMoviePlanPhysicalContactTargets,
  IAutoMoviePoses,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieEngineText } from "../../text/AutoMovieEngineText";
import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import type { IPhysicalContactPoseReference } from "../physical-contact-targets/IPhysicalContactPoseReference";
import { PHYSICAL_COUPLED_RELATIONSHIP_LIMIT } from "../physical-simulation/PHYSICAL_COUPLED_RELATIONSHIP_LIMIT";
import { PHYSICAL_TARGET_LIMITS } from "../physical-simulation/PHYSICAL_TARGET_LIMITS";
import { physicalCoupledTargetDependencies } from "./physicalCoupledTargetDependencies";
import { prepareInitialPhysicalContactTargets } from "../physical-contact-targets/prepareInitialPhysicalContactTargets";
import type { preparePhysicalContactBindingAdmission } from "../physical-contact-targets/preparePhysicalContactBindingAdmission";
import { preparePhysicalContactTargetBones } from "../physical-contact-targets/preparePhysicalContactTargetBones";
import { preparePhysicalContactTargetRows } from "../physical-contact-targets/preparePhysicalContactTargetRows";
import { prepareSolvePhysicalTargetForest } from "./prepareSolvePhysicalTargetForest";

/**
 * Prepare the fits of a scene's mutually adjustable groups.
 * Returns: The fit of one group against one candidate scene. Participating
 * roots and outside receivers borrow the simultaneous placement. All admitted
 * geometric rows share one bounded solve. Only convergence supplies goals.
 */
export function preparePlanPhysicalCoupledTargets(
  fixed: Pick<IInput, "scene" | "geometry" | "floor">,
  participating: readonly string[],
  admission: ReturnType<typeof preparePhysicalContactBindingAdmission>,
): (moment: Pick<IInput, "members" | "actual">) => IResult {
  const { repeated, profiles } = admission;
  const bodies: IPreparedBody[] = repeated
    ? []
    : fixed.scene.bodies
        .filter((body) => participating.includes(body.id))
        .map((body) => ({
          body,
          admit: admission.forBody(body),
          seed: prepareInitialPhysicalContactTargets(body.profile, body.id),
          bonesOf: preparePhysicalContactTargetBones(
            body.profile,
            body.selfAvoidance,
          ),
          rowsOf: preparePhysicalContactTargetRows({
            body: body.id,
            profiles,
            selfAvoidance: body.selfAvoidance,
            geometry: fixed.geometry,
            floor: fixed.floor,
          }),
        }));
  return (moment: Pick<IInput, "members" | "actual">): IResult =>
    plan({ ...fixed, ...moment }, repeated, profiles, bodies);
}

/**
 * Fit one group.
 */
function plan(
  input: IInput,
  repeated: boolean,
  profiles: Readonly<Record<string, IAutoMoviePhysicalProfile>>,
  bodies: readonly IPreparedBody[],
): IResult {
  const members: Member[] = [...input.members].sort(
    (a: Member, b: Member): number =>
      AutoMovieEngineText.compareCodeUnits(a.body, b.body),
  );
  const participating: string[] = members.map(
    (member: Member): string => member.body,
  );
  if (
    members.length < 2 ||
    participating.some(
      (body, index) => participating.indexOf(body) !== index,
    ) ||
    repeated
  )
    return {
      kind: "refused",
      reason: "membership",
      detail:
        "A coupled fit requires at least two distinct admitted scene bodies.",
    };

  const plans: PreparedMember[] = [];
  let relationships: number = 0;
  for (const member of members) {
    const preparedBody = bodies.find(({ body }) => body.id === member.body);
    if (
      preparedBody === undefined ||
      (preparedBody.body.mode.kind !== "kinematic" && member.target.strength === 0)
    )
      return {
        kind: "refused",
        reason: "membership",
        detail: member.body + ": expected an active scene target.",
      };
    const { body } = preparedBody;
    if (
      !body.profile.segments.every(
        (segment: IAutoMoviePhysicalProfile["segments"][number]): boolean =>
          hasPose(input.actual, body.id, segment.bone) &&
          Object.hasOwn(member.target.segments, segment.bone),
      )
    )
      return {
        kind: "refused",
        reason: "poses",
        detail: member.body + ": expected complete authored and actual poses.",
      };
    try {
      preparedBody.admit(member.target.bindings, member.target.pointBounds);
    } catch (error: unknown) {
      if (!(error instanceof Error)) throw error;
      return {
        kind: "refused",
        reason: "bindings",
        detail: error.message,
      };
    }
    const bindings: IAutoMoviePhysicalContactBinding[] = [
      ...(member.target.bindings ?? []),
    ].sort(
      (
        a: IAutoMoviePhysicalContactBinding,
        b: IAutoMoviePhysicalContactBinding,
      ): number => AutoMovieEngineText.compareCodeUnits(a.id, b.id),
    );
    const points: IAutoMoviePhysicalPointBound[] = [
      ...(member.target.pointBounds ?? []),
    ].sort(
      (
        a: IAutoMoviePhysicalPointBound,
        b: IAutoMoviePhysicalPointBound,
      ): number => AutoMovieEngineText.compareCodeUnits(a.id, b.id),
    );
    relationships += bindings.length + points.length;
    if (relationships > PHYSICAL_COUPLED_RELATIONSHIP_LIMIT)
      return {
        kind: "refused",
        reason: "budget",
        detail: "Coupled relationship budget exceeded.",
      };
    if (
      bindings.some(
        (binding: IAutoMoviePhysicalContactBinding): boolean =>
          binding.weight > 0 &&
          !hasPose(input.actual, binding.target.body, binding.target.bone),
      ) ||
      points.some(
        (bound: IAutoMoviePhysicalPointBound): boolean =>
          !hasPose(input.actual, bound.reference.body, bound.reference.bone),
      )
    )
      return {
        kind: "refused",
        reason: "poses",
        detail:
          member.body + ": a relationship reference lacks a simultaneous pose.",
      };
    const own: Plan = {
      body: body.id,
      profiles,
      targets: member.target.segments,
      actual: input.actual,
      bindings,
      pointBounds: points,
      selfAvoidance: body.selfAvoidance,
      supports: member.supports,
      geometry: input.geometry,
      floor: input.floor,
    };
    plans.push({
      body: body.id,
      profile: body.profile,
      plan: own,
      seed: preparedBody.seed,
      bones: preparedBody.bonesOf(own),
      rowsOf: preparedBody.rowsOf,
    });
  }
  if (!physicalCoupledTargetDependencies(plans))
    return {
      kind: "refused",
      reason: "dependency",
      detail:
        "Each member must reach and be reached by another adjustable binding receiver.",
    };

  const bones: string[] = plans.flatMap((member: PreparedMember): string[] =>
    member.bones.map((bone: string): string => qualify(member.body, bone)),
  );
  const joints: IAutoMoviePhysicalJoint[] = plans.flatMap(
    (member: PreparedMember): IAutoMoviePhysicalJoint[] =>
      member.profile.joints.map(
        (joint: IAutoMoviePhysicalJoint): IAutoMoviePhysicalJoint => ({
          ...joint,
          id: qualify(member.body, joint.id),
          parent: qualify(member.body, joint.parent),
          child: qualify(member.body, joint.child),
        }),
      ),
  );

  const coordinates: number = joints.reduce(
    (sum: number, joint: IAutoMoviePhysicalJoint): number =>
      sum + (bones.includes(joint.child) ? freeCoordinates(joint) : 0),
    0,
  );
  if (coordinates > PHYSICAL_TARGET_LIMITS.coordinates)
    return {
      kind: "refused",
      reason: "budget",
      detail: "Coupled target coordinate budget exceeded.",
    };

  const initial: Record<string, IAutoMovieRigidTransform> = {};
  const localReaders: ReturnType<typeof localView>[] = [];
  const prepared: ReturnType<IPreparedBody["rowsOf"]>[] = [];
  let scalarRows: number = 0;
  try {
    for (const member of plans) {
      const seed: IAutoMoviePoses = member.seed(member.plan);
      localReaders.push(localView(member.body, Object.keys(seed)));
      for (const [bone, pose] of Object.entries(seed))
        initial[qualify(member.body, bone)] = pose;
    }
    for (const [index, member] of plans.entries()) {
      const rows: ReturnType<IPreparedBody["rowsOf"]> =
        member.rowsOf(member.plan, () => initial, {
          key: (bone: string): string => qualify(member.body, bone),
          local: localReaders[index]!,
          resolve,
        });
      scalarRows += rows.coupledScalarRows;
      if (scalarRows > PHYSICAL_TARGET_LIMITS.rows)
        return {
          kind: "refused",
          reason: "budget",
          detail: "Coupled target residual row budget exceeded.",
        };
      prepared.push(rows);
    }
  } catch (error: unknown) {
    if (!(error instanceof Error)) throw error;
    return { kind: "refused", reason: "geometry", detail: error.message };
  }

  const rows: Rows[] = prepared.flatMap(
    (body: (typeof prepared)[number]): Rows[] => body.rows,
  );
  const tolerance: number = Math.min(
    ...prepared.map(
      (member: (typeof prepared)[number]): number => member.tolerance,
    ),
  );
  const iterations: number = Math.max(
    ...prepared.map(
      (member: (typeof prepared)[number]): number => member.iterations,
    ),
  );
  let solved: ReturnType<ReturnType<typeof prepareSolvePhysicalTargetForest>>;
  try {
    solved = prepareSolvePhysicalTargetForest({
      segments: Object.keys(initial).map((bone: string): { bone: string } => ({
        bone,
      })),
      joints,
      bones,
    })({
      targets: initial,
      tolerance,
      iterations,
      measure: (poses: IAutoMoviePoses): number[] =>
        rows.flatMap((row: Rows): number[] => row.measure(poses)),
      linearize: AutoMovieEnginePhysics.prepareLinearizePhysicalTargetRows(rows),
    });
  } catch (error: unknown) {
    if (!(error instanceof Error)) throw error;
    return { kind: "refused", reason: "geometry", detail: error.message };
  }
  const report: Report = {
    tolerance,
    iterations: solved.iterations,
    residual: solved.residual,
    witnesses: prepared.flatMap(
      (member: (typeof prepared)[number], index: number): Witness[] => [
        ...member.bindings.map(
          (binding: (typeof member.bindings)[number]): Witness => ({
            body: plans[index]!.body,
            id: binding.id,
            kind: "binding",
            components: binding.rows.measure(solved.targets),
          }),
        ),
        ...member.points.map(
          (point: (typeof member.points)[number]): Witness => ({
            body: plans[index]!.body,
            id: point.id,
            kind: "point",
            components: point.rows.measure(solved.targets),
          }),
        ),
      ],
    ),
  };
  if (solved.residual > tolerance)
    return {
      ...report,
      kind: "unconverged",
      reason: solved.iterations === iterations ? "iteration-budget" : "stalled",
    };
  return {
    ...report,
    kind: "converged",
    targets: Object.fromEntries(
      plans.map(
        (member: PreparedMember, index: number): [string, IAutoMoviePoses] => [
          member.body,
          localReaders[index]!(solved.targets),
        ],
      ),
    ),
  };

  /**
   * Outside bodies retain their original actual placements for the full fit.
   */
  function resolve(body: string, bone: string): IPhysicalContactPoseReference {
    if (!participating.includes(body))
      return {
        read: (): IAutoMovieRigidTransform => input.actual[body]![bone]!,
      };
    const key: string = qualify(body, bone);
    return {
      key,
      read: (poses: IAutoMoviePoses): IAutoMovieRigidTransform => poses[key]!,
    };
  }
}
type Body = IAutoMoviePhysicalSimulationInput.IBody;
type Target = IAutoMoviePhysicalSimulationInput.ITarget;
type Plan = IAutoMoviePlanPhysicalContactTargets.IInput;

type Rows = IAutoMovieLinearizePhysicalTargetRows.IRows;

type Member = {
  readonly body: string;
  /**
   * The active admitted interval goal.
   */
  readonly target: Target;
  /**
   * Actual support rows selected for that same interval.
   */
  readonly supports?: Plan["supports"];
};

type IInput = {
  /**
   * Admitted body profiles and relationship budgets.
   */
  readonly scene: IAutoMoviePhysicalSimulationInput.IInput;
  /**
   * One mutually dependent group, in any order.
   */
  readonly members: readonly Member[];
  /**
   * World transforms from a single simultaneous snapshot.
   */
  readonly actual: Plan["actual"];
  readonly geometry: IAutoMoviePreparePhysicalGeometry.IQueries;
  /**
   * Existing world floor lower bound, metres.
   */
  readonly floor: number;
};
type Witness = IAutoMoviePhysicalCoupledTargetFit.IWitness;
type Report = IAutoMoviePhysicalCoupledTargetFit.IReport;

type Refusal = Omit<
  IAutoMoviePhysicalCoupledTargetFitRefused,
  keyof IAutoMoviePhysicalCoupledTargetFit.IInterval
>;

type IResult =
  | (Report & {
      readonly kind: "converged";
      readonly targets: Readonly<Record<string, IAutoMoviePoses>>;
    })
  | (Report & {
      readonly kind: "unconverged";
      readonly reason: "iteration-budget" | "stalled";
    })
  | Refusal;

interface IPreparedBody {
  body: Body;
  admit: ReturnType<
    ReturnType<typeof preparePhysicalContactBindingAdmission>["forBody"]
  >;
  seed: ReturnType<typeof prepareInitialPhysicalContactTargets>;
  bonesOf: ReturnType<typeof preparePhysicalContactTargetBones>;
  rowsOf: ReturnType<typeof preparePhysicalContactTargetRows>;
}

type PreparedMember = {
  readonly seed: IPreparedBody["seed"];
  readonly body: string;
  readonly profile: IAutoMoviePhysicalProfile;
  readonly plan: Plan;
  readonly bones: readonly string[];
  readonly rowsOf: IPreparedBody["rowsOf"];
};

/**
 * Read one body's local bone view of the qualified world poses.
 */
function localView(
  body: string,
  names: readonly string[],
): (poses: IAutoMoviePoses) => IAutoMoviePoses {
  const keys: string[] = names.map((bone: string): string =>
    qualify(body, bone),
  );
  return (poses: IAutoMoviePoses): IAutoMoviePoses =>
    Object.fromEntries(
      names.map(
        (bone: string, index: number): [string, IAutoMovieRigidTransform] => [
          bone,
          poses[keys[index]!]!,
        ],
      ),
    );
}

function freeCoordinates(joint: IAutoMoviePhysicalJoint): number {
  return joint.axes.filter(
    (axis: IAutoMoviePhysicalJointAxis): boolean => axis.maximum > axis.minimum,
  ).length;
}

function hasPose(actual: Plan["actual"], body: string, bone: string): boolean {
  const poses: IAutoMoviePoses | undefined = actual[body];
  return (
    Object.hasOwn(actual, body) &&
    poses !== undefined &&
    Object.hasOwn(poses, bone)
  );
}

function qualify(body: string, bone: string): string {
  return JSON.stringify([body, bone]);
}
