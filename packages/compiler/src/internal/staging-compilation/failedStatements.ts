import type {
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { IPasses } from "./IPasses";
import { addressKey } from "./addressKey";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { locateStatement } from "./locateStatement";

/**
 * Find the statements with which a staging could not be played, so that all others are.
 *
 * Those that the findings name come first. When they name none, it is all that ask something of a
 * body which the findings name, and when they name no body either, all that are left. So every
 * call finds one at least, and in the end the bodies stand where they begin.
 *
 * @param staging The staging in whose places the findings speak.
 * @returns Their names by `addressKey`, because another reading has other numbers. None when nothing
 *   was left that could go.
 */
export function failedStatements(
  staging: IAutoMovieResolvedStaging,
  errors: readonly Pick<IPasses.IFinding, "segments">[],
): readonly string[] {
  const asking: readonly IAutoMovieResolvedStatement[] = staging.statements.filter(
    ({ statement }) => statement.type !== "instant",
  );
  const bodies: readonly unknown[] = errors.flatMap(
    ({ segments: [list, body] }) => (list === "bodies" ? [body] : []),
  );
  const failed: readonly IAutoMovieResolvedStatement[] = [
    asking.filter(({ address }) => {
      const here: readonly (string | number)[] = locateStatement(staging.staging.statements, address);
      return errors.some(({ segments }) => here.every((step, index) => segments[index] === step));
    }),
    asking.filter((resolved) => bodiesOf(resolved).some((body) => bodies.includes(body))),
    asking,
  ].find((some) => some.length > 0) ?? [];
  return failed.map(({ address }) => addressKey(address));
}

/** Every body of which a statement asks something. */
function bodiesOf(
  { frames, bodies, sets, coordinates }: IAutoMovieResolvedStatement,
): readonly number[] {
  return [
    ...frames.flatMap(bodiesOfFrame),
    ...bodies,
    ...sets.flatMap(({ parts }) => parts.map(({ body }) => body)),
    ...coordinates.map(({ body }) => body),
  ];
}
