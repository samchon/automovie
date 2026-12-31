import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { IPasses } from "../leg-solving/IPasses";
import { settleJoint } from "../pose-solve/settleJoint";
import { sameInput } from "../span-recalling/sameInput";
import { hasCurve } from "../staging-opening/hasCurve";
import { numberBodies } from "./numberBodies";

/**
 * Bind the service that solves a pose so that the numbers of the bodies in the staging do not count.
 *
 * What asks it and what reads its answer use the numbers of the staging.
 */
export function bindPoses(
  { solvePose, prepareClearance }: Pick<IPasses, "solvePose" | "prepareClearance">,
): Pick<IPasses, "solvePose"> & Required<Pick<IPasses, "isTied">> {
  // narrowPose has already given each question its own statement and moment
  // numbers. A later pass can use a settled answer in those same numbers.
  const preceding = new Map<string, { pass: number; question: unknown; answer: ReturnType<typeof solvePose> }>();
  return {
    isTied: settleJoint.prepareTies(),
    solvePose: (unit, asked) => {
      const { props, widen, locate } = numberBodies(asked, (rigs) => prepareClearance(unit, { rigs }).value!);
      const goal = repeatedGoal(props);
      const previous = goal && preceding.get(goal.name);
      const answer = goal && previous && previous.pass !== goal.pass && sameInput(previous.question, goal.question)
        ? previous.answer
        : solvePose(unit, props);
      if (goal && answer.success && !answer.warnings?.length && answer.value.stopped === "settled" &&
        answer.value.answers.length === 1 && answer.value.answers[0]!.statement === 0 &&
        answer.value.answers[0]!.outcome.type === "met" && !answer.value.limits.length)
        preceding.set(goal.name, { pass: goal.pass, question: goal.question, answer });
      const warnings = answer.warnings && { warnings: answer.warnings.map(locate) };
      if (answer.success) return { ...answer, ...warnings, value: widen(answer.value) };
      const errors = answer.errors.map(locate);
      return answer.value === null
        ? { ...answer, ...warnings, errors }
        : { ...answer, ...warnings, errors, value: widen(answer.value) };
    },
  };
}

/** Only the occurrence of the final pass may differ, including for the enclosing cycles. */
function repeatedGoal(props: AutoMovieKinematicsPoseSolve.IProps) {
  const { staging, part } = props;
  const [one] = staging.statements;
  if (staging.statements.length !== 1 || !one?.address.passes.length ||
    one.statement.type !== "goal" || one.statement.aim.type !== "measure" ||
    one.statement.aim.measure.type !== "coordinate" || one.from !== one.to ||
    one.frames.length || one.statements.length || hasCurve(one.statement) ||
    part.unknowns.some((unknown) => unknown.root) || props.kept.length || props.solids ||
    props.reach || props.rates || props.ways.length || props.masses.length || props.moved.length ||
    props.tracks?.length || props.stays?.length || props.rolled?.length || props.tied?.length ||
    props.guess || props.former || props.bases ||
    props.near.bodies.some(({ rates, velocity }) => rates || velocity)) return null;
  const { path, passes } = one.address;
  const address = { path, passes: passes.slice(0, -1) };
  return {
    name: JSON.stringify(address),
    pass: passes.at(-1)!,
    question: {
      ...props,
      staging: { ...staging, statements: [{ ...one, address }] },
    },
  };
}
