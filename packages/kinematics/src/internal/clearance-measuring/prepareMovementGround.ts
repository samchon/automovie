import type { IAutoMovieResolvedPieces } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IJoinedCoordinates } from "../staged-motion/IJoinedCoordinates";
import type { IWritingBase } from "../staged-motion/IWritingBase";
import { prepareWriting } from "../staged-motion/prepareWriting";
import { findRigRules } from "../staging-reporting/findRigRules";
import type { IMovementGround } from "./IMovementGround";
import type { IPairGround } from "./IPairGround";
import { openContext } from "./openContext";
import { preparePairGround } from "./preparePairGround";

/**
 * Prepare to measure many movements of one staging at its seconds.
 *
 * Between two looks most bodies move as before. A body whose entries are the same ones keeps what
 * was made of them, and a movement that is looked at twice is opened once.
 */
export function prepareMovementGround(
  { prepared, schedule, staging, meetings }: Pick<AutoMovieKinematicsClearanceMeasuring.IMovement, "schedule" | "staging" | "meetings"> &
    Partial<Pick<AutoMovieKinematicsClearanceMeasuring.IMovement, "prepared">>,
): IMovementGround {
  // The writer only needs the bodies and their intervals for an independent
  // movement. Keep the resolved clock, including every cut, and the meetings
  // for pair selection. The source staging still identifies the shared ground.
  const source = meetings === undefined
    ? staging
    : { ...staging, statements: meetings.map((number) => staging.statements[number]!) };
  const base: IWritingBase = prepareWriting(
    source,
    schedule,
    schedule.seconds[1]!,
  );
  const covered: { readonly from: Entries; readonly entries: Entries }[] = [];
  const joined: { readonly from: Entries; readonly curves: IJoinedCoordinates }[] = [];
  const kept: IWritingBase = {
    ...base,
    cover: (body, from, report) => {
      const known = covered[body];
      if (known !== undefined && isSame(known.from, from)) return known.entries;
      const entries: Entries = base.cover(body, from, report);
      covered[body] = { from, entries };
      return entries;
    },
    join: (body, from, report) => {
      const known = joined[body];
      if (known !== undefined && isSame(known.from, from)) return known.curves;
      const curves: IJoinedCoordinates = base.join(body, from, report);
      joined[body] = { from, curves };
      return curves;
    },
  };
  let last: { readonly pieces: Entries; readonly context: IMeasureContext } | undefined;
  let pairs: IPairGround | undefined;
  const open = (pieces: Entries): IMeasureContext => {
    if (last === undefined || last.pieces !== pieces)
      last =
        { pieces, context: openContext({ staging: source, schedule, pieces }, kept) };
    return last.context;
  };
  return {
    staging,
    schedule,
    open,
    get pairs() {
      pairs ??= preparePairGround(last?.context ?? open([]), prepared?.rules ?? staging.bodies.map((
        { rig },
      ) => findRigRules(rig)), meetings);
      return pairs;
    },
  };
}

type Entries = readonly IAutoMovieResolvedPieces[];

/** Whether a body has the same entries. */
function isSame(before: Entries, now: Entries): boolean {
  return before.length === now.length &&
    before.every((one, index) => one === now[index]);
}
