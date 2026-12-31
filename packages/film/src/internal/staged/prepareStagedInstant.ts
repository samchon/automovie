import type {
  IAutoMovieShotMoment,
  IAutoMovieStagedMotion,
  IAutoMovieStagingAddress,
  IAutoMovieStagingReport,
} from "@automovie/interface";

import type { IFilmResult } from "../binding/IFilmResult";
import { refuse } from "../diagnostics/refuse";
import { addressText } from "./addressText";

/** Bind a shot's bounds and events to one motion, opening only the sides they request. */
export function prepareStagedInstant(
  motion: Pick<IAutoMovieStagedMotion, "instants" | "events">,
  report:
    | Pick<IAutoMovieStagingReport, "statements">
    | (() => Pick<IAutoMovieStagingReport, "statements"> | null)
    | null,
): (moment: Moment, onReport?: () => void) => IFilmResult<number> {
  const sides = new Map<Moment["side"], Map<string, IName>>();
  function list(side: Moment["side"]): readonly IInstant[] {
    return side === "at"
      ? motion.instants
      : motion.events.filter(({ kind }) => kind === side);
  }
  function index(side: Moment["side"]): Map<string, IName> {
    const names = new Map<string, IName>();
    for (const instant of list(side)) {
      const { path, passes } = instant.statement;
      const key: string = JSON.stringify(path);
      const name: IName = names.get(key) ??
        { depths: new Map(), occurrences: [] };
      name.occurrences.push(instant);
      names.set(key, name);
      let branch: IBranch = name.depths.get(passes.length) ??
        { children: new Map(), last: -Infinity };
      name.depths.set(passes.length, branch);
      for (const pass of passes) {
        branch.last = Math.max(branch.last, pass);
        const next: IBranch = branch.children.get(pass) ??
          { children: new Map(), last: -Infinity };
        branch.children.set(pass, next);
        branch = next;
      }
      branch.first ??= instant;
    }
    sides.set(side, names);
    return names;
  }
  return (moment, onReport): IFilmResult<number> => {
    const names = sides.get(moment.side) ?? index(moment.side);
    const name = names.get(JSON.stringify(moment.path));
    let branch = name?.depths.get(moment.passes.length);
    for (const pass of moment.passes) {
      if (!branch) break;
      branch = branch.children.get(pass < 0 ? branch.last + 1 + pass : pass);
    }
    const first = branch?.first;
    if (!first) {
      const last = moment.path.at(-1);
      const near = name?.occurrences ?? list(moment.side).filter(
        ({ statement }) => statement.path.at(-1) === last,
      );
      return refuse(
        "film.bind",
        "edit",
        [],
        addressText(moment),
        "The address of one declared moment",
        near.length
          ? `The motion has no such moment. It has ${near.map(({ statement }): string => addressText(statement)).join(", ")}.`
          : "The motion has no moment with this name.",
        "Name the ids from outside to inside, and one pass for each enclosing cycle.",
      );
    }
    if (first.second !== null) return { success: true, value: first.second };
    const resolvedReport: Pick<IAutoMovieStagingReport, "statements"> | null =
      typeof report === "function" ? report() : report;
    if (typeof report === "function") onReport?.();
    const missed: string[] = (resolvedReport?.statements ?? [])
      .filter(({ statement }): boolean => JSON.stringify([statement.path, statement.passes]) ===
        JSON.stringify([first.statement.path, first.statement.passes]))
      .flatMap(({ answers }): string[] => answers.map(({ outcome }): string => outcome.type))
      .filter((type): boolean => type !== "met");
    return refuse("film.bind", "edit", [], addressText(first.statement), "A moment that the motion reaches",
      `This instant was not reached: its event never came, or the motion ends before it.${
        missed.length ? ` Its statement was answered with ${missed.join(", ")}.` : ""}`,
      "Correct the staging, or bind the shot to a moment that is reached.");
  };
}

interface IInstant {
  readonly statement: IAutoMovieStagingAddress;
  readonly second: number | null;
}

interface IBranch {
  readonly children: Map<number, IBranch>;
  last: number;
  first?: IInstant;
}

interface IName {
  readonly depths: Map<number, IBranch>;
  readonly occurrences: IInstant[];
}

type Moment = Pick<IAutoMovieShotMoment, "path" | "passes" | "side">;
