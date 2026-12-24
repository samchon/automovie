import type { StagedFinding } from "../staged-answers/StagedFinding";
import { HELD_PART } from "./HELD_PART";
import type { HeldCones } from "./HeldCones";
import type { IHeldAnswer } from "./IHeldAnswer";
import type { IHeldModel } from "./IHeldModel";
import type { IHeldSolution } from "./IHeldSolution";
import type { IMassBreach } from "./IMassBreach";
import type { IMassProgram } from "./IMassProgram";
import type { IMassRow } from "./IMassRow";
import { measureMassBreach } from "./measureMassBreach";
import { solveHeldPasses } from "./solveHeldPasses";
import { spanHeldPieces } from "./spanHeldPieces";
import { tellMassBreach } from "./tellMassBreach";
import { widenMassRows } from "./widenMassRows";

/**
 * Find the movement that passes least what bounds it, where none stays within.
 *
 * The known planes tell the least by which the contacts have to reach farther. With so much
 * more, and the part of the tolerance that a search may take, a movement is sought again from
 * the known planes on, which may show further ones. So the reach grows from below to the least
 * that is enough. Where the contacts have nothing to do with it, as in a
 * flight, the end is missed by the least instead, first its place and then its speed.
 *
 * @param last The search that proved that there is none.
 * @returns `null` where the search ended without an answer.
 */
export function loosenHeldMasses(
  model: IHeldModel,
  statics: Omit<IMassProgram, "units">,
  cones: HeldCones,
  last: IHeldSolution,
  tolerance: number,
): IHeldAnswer | null {
  const { groups, size } = model;
  const phases = groups.flatMap(({ level }) => level.phases);
  const ranked: boolean = statics.wishes.length > 0;
  const passed: Map<Bound, IMassBreach> = new Map();
  let [rows, reach]: [readonly IMassRow[], number] = [statics.rows, 0];
  let proven: IHeldSolution = last;
  const add = (kind: Bound, { excess, pieces }: IMassBreach): void => {
    passed.set(kind, {
      excess: excess + (passed.get(kind)?.excess ?? 0),
      pieces,
    });
  };

  for (let round: number = 0; round < ROUNDS; ++round) {
    const { program } = proven;
    const farther: IMassBreach | undefined = measureMassBreach(
      program,
      "region",
    );
    if (farther) {
      add("region", farther);
      reach += farther.excess + HELD_PART * tolerance;
    } else {
      const away: IMassBreach | undefined = measureMassBreach(
        program,
        "end",
        "speed",
      );
      if (!away) return null;
      add("end", away);
      rows = widenMassRows(rows, "end", away.excess);
      const faster: IMassBreach | undefined = measureMassBreach(
        { ...program, rows: widenMassRows(program.rows, "end", away.excess) },
        "speed",
      );
      if (!faster) return null;
      add("speed", faster);
      rows = widenMassRows(rows, "speed", faster.excess);
    }

    const open: IHeldSolution = solveHeldPasses(
      model,
      { ...statics, rows },
      cones,
      ranked,
      true,
      { values: [], laid: proven.laid },
      tolerance,
      reach,
    );
    if (open.type === "stalled") return null;
    if (open.type === "none") {
      proven = open;
      continue;
    }
    const found: IHeldSolution = solveHeldPasses(
      model,
      { ...statics, rows },
      cones,
      ranked,
      false,
      open,
      tolerance,
      reach,
    );
    if (found.type !== "solved") return null;
    const findings: readonly StagedFinding[] = [...passed].flatMap(
      ([kind, breach]) =>
        tellMassBreach(
          { phases },
          spanHeldPieces(model),
          kind,
          breach,
          size,
          tolerance,
        ),
    );
    return { values: found.values, reach, findings };
  }
  return null;
}

type Bound = "region" | "end" | "speed";

/** Times that what bounds the movement is widened. Each adds the planes that the last answer passed. */
const ROUNDS: number = 40;
