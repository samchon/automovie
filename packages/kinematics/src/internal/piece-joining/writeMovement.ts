import type {
  IAutoMovieStagedLoose,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import { locateFindings } from "../finding-placing/locateFindings";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { ILooseRun } from "../loose-running/ILooseRun";
import { stiffLoose } from "../loose-running/stiffLoose";
import { eventsOfImpacts } from "../strike-resolving/eventsOfImpacts";
import { impactsOfRuns } from "../strike-resolving/impactsOfRuns";

/**
 * Write a movement as the motion that is played.
 *
 * A loose part has the states of its runs. One that nobody has run keeps its rest shape on its body. A closed
 * loop of joints is open from the second of its run on, or from the begin of its body where it was open there.
 *
 * The motion that is given out has a name, and is written and tested once. Every other one is a draft,
 * which is read once more while the staging is solved.
 *
 * @param movement The movement, in which the roots and joints that moved by themselves are laid already.
 * @param props.name The name of the motion that is given out, or `null` for a draft.
 * @param props.loose What moved by itself, in order of time.
 * @param props.end Second at which it ends. Absent, the end of the staging.
 */
export function writeMovement(
  timed: ITimed,
  { pieces }: Pick<IMovement, "pieces">,
  props: { readonly name: string | null; readonly loose: readonly Pick<ILooseRun, "loose" | "events" | "opened">[]; readonly end?: number },
): IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion | null> {
  const { name } = props;
  const { passes, staging, schedule } = timed;
  const stored: Map<number, IAutoMovieStagedLoose[]> = new Map();
  for (const { body, parts } of props.loose.flatMap(({ loose }) => loose))
    stored.set(body, [...(stored.get(body) ?? []), ...parts]);
  for (const { body, parts } of stiffLoose(staging, schedule)) {
    const known: readonly IAutoMovieStagedLoose[] = stored.get(body) ?? [];
    stored.set(body, [
      ...known,
      ...parts.filter(({ part }) => !known.some((one) => one.part === part)),
    ]);
  }
  const loose: readonly AutoMovieKinematicsMotionWriting.ILoose[] = [...stored]
    .sort(([a], [b]) => a - b)
    .map(([body, parts]) => ({ body, parts: [...parts].sort((a, b) => a.part - b.part || a.interval.start - b.interval.start) }));
  const opened: readonly AutoMovieKinematicsMotionWriting.IOpened[] = [
    ...staging.bodies.flatMap(({ from, start }, body) =>
      (start?.loose?.opened ?? []).map((coupling) => ({
        body,
        coupling,
        second: schedule.seconds[from]!,
      }))),
    ...props.loose.flatMap((run) => run.opened ?? []),
  ];
  const written: AutoMovieKinematicsMotionWriting.IProps = {
    staging,
    schedule,
    pieces,
    loose,
    events: [
      ...impactsOfRuns(staging, props.loose),
      ...eventsOfImpacts(timed, pieces, props.end ?? Infinity),
    ],
    ...(opened.length === 0 ? {} : { opened }),
    ...(props.end === undefined ? {} : { end: props.end }),
  };
  return locateFindings(
    staging,
    staging.statements,
    name === null
      ? AutoMovieKinematicsMotionWriting.draft(written)
      : passes.writeMotion(name, written),
  );
}
