import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { sameContent } from "../frame-reading/sameContent";
import type { IPasses } from "../leg-solving/IPasses";

/**
 * Let a pose that is asked once more in one play begin at the answer that it had.
 *
 * A play leads a step anew under the masses that it has moved, and corrects a time more than once. The question
 * has the same name and the same statements then, and its answer hardly moves. One that is asked again word for
 * word begins where it began before, so that a kept answer to it is found.
 */
export function recallPoses({ solvePose }: Pick<IPasses, "solvePose">): Pick<IPasses, "solvePose"> {
  const known: Map<string, IAnswered> = new Map();
  return {
    solvePose: (unit, asked) => {
      // Without a round nothing goes anywhere.
      if (asked.rounds === 0) return solvePose(unit, asked);
      const last: IAnswered | undefined = known.get(unit);
      const former: IAnswered["former"] = last === undefined || !asksAgain(last.asked, asked)
        ? undefined
        : isSame(last.asked, asked) ? last.former : last.pose;
      const solved = solvePose(unit, former === undefined ? asked : { ...asked, former });
      // Steps that did not settle have left their pose anywhere on their way.
      if (solved.value?.stopped === "settled") known.set(unit, { asked, former, pose: solved.value.pose });
      else known.delete(unit);
      return solved;
    },
  };
}

type IProps = AutoMovieKinematicsPoseSolve.IProps;

/** Whether two questions ask the same statements of the same freedoms. */
function asksAgain(a: IProps, b: IProps): boolean {
  return sameContent(a.part.unknowns, b.part.unknowns) && sameContent(a.part.statements, b.part.statements) &&
    a.staging.statements.length === b.staging.statements.length &&
    a.staging.statements.every(({ statement: { id } }, index) => id === b.staging.statements[index]!.statement.id);
}

/** Whether nothing that a play can change differs between two questions that ask the same. */
function isSame(a: IProps, b: IProps): boolean {
  return CHANGED.every((name) => sameContent(a[name], b[name]));
}

const CHANGED: readonly (keyof IProps)[] = ["near", "guess", "masses", "kept", "bases", "reach", "rates", "moved"];

/** A question with its pose. */
interface IAnswered {
  readonly asked: IProps;

  /** Where it began, or `undefined` where nothing was known. */
  readonly former: AutoMovieKinematicsPoseSolve.ISolved["pose"] | undefined;
  readonly pose: AutoMovieKinematicsPoseSolve.ISolved["pose"];
}
