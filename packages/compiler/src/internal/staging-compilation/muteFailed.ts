import type { IAutoMovieResolvedStaging, IAutoMovieResolvedStatement } from "@automovie/interface";

import type { IPasses } from "./IPasses";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { locateStatement } from "./locateStatement";
import { muteStatement } from "./muteStatement";

/**
 * Leave out the statements with which a staging could not be played, so that all others are.
 *
 * Those that the findings name go first. When they name none, all go that ask something of a
 * body which the findings name, and when they name no body either, all that are left. So every
 * call leaves out one at least, and in the end the bodies stand where they begin.
 *
 * @returns The staging without them, or `null` when nothing was left that could go.
 */
export function muteFailed(
  staging: IAutoMovieResolvedStaging,
  errors: readonly Pick<IPasses.IFinding, "segments">[],
): IAutoMovieResolvedStaging | null {
  const asking: readonly IAutoMovieResolvedStatement[] = staging.statements.filter(({ statement }) => statement.type !== "instant");
  const bodies: readonly unknown[] = errors.flatMap(({ segments: [list, body] }) => (list === "bodies" ? [body] : []));
  const failed: readonly IAutoMovieResolvedStatement[] | undefined = [
    asking.filter(({ address }) => {
      const here: readonly (string | number)[] = locateStatement(staging.staging.statements, address);
      return errors.some(({ segments }) => here.every((step, index) => segments[index] === step));
    }),
    asking.filter((resolved) => bodiesOf(resolved).some((body) => bodies.includes(body))),
    asking,
  ].find((some) => some.length > 0);
  if (failed === undefined) return null;
  return { ...staging, statements: staging.statements.map((one) => (failed.includes(one) ? muteStatement(one) : one)) };
}

/** Every body of which a statement asks something. */
function bodiesOf({ frames, bodies, sets, coordinates }: IAutoMovieResolvedStatement): readonly number[] {
  return [
    ...frames.flatMap(bodiesOfFrame),
    ...bodies,
    ...sets.flatMap(({ parts }) => parts.map(({ body }) => body)),
    ...coordinates.map(({ body }) => body),
  ];
}
