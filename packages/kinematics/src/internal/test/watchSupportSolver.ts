import type { IBoundedSupportSolver } from "../mass-movement/IBoundedSupportSolver";
import { prepareBoundedSupportSolver } from "../mass-movement/prepareBoundedSupportSolver";
import { countPrograms } from "./countPrograms";

/** Prepare a bounded support solver that also tells how many programs each of its questions solved. */
export function watchSupportSolver(): watchSupportSolver.IWatched {
  const own: IBoundedSupportSolver = prepareBoundedSupportSolver();
  let spent: watchSupportSolver.ISpent = { feasible: 0, project: 0, search: 0 };
  function spend<Answer>(asked: keyof watchSupportSolver.ISpent, act: () => Answer): Answer {
    const { value, programs } = countPrograms(act);
    spent = { ...spent, [asked]: spent[asked] + programs };
    return value;
  }
  const solver: IBoundedSupportSolver = Object.assign(
    (...asked: Parameters<IBoundedSupportSolver>): boolean => spend("feasible", () => own(...asked)),
    {
      project: (...asked: Parameters<IBoundedSupportSolver["project"]>) =>
        spend("project", () => own.project(...asked)),
      search: (...asked: Parameters<IBoundedSupportSolver["search"]>) => {
        const reach = own.search(...asked);
        return (x: number, z: number) => spend("search", () => reach(x, z));
      },
    },
  );
  return {
    solver,
    take: (): watchSupportSolver.ISpent => {
      const taken: watchSupportSolver.ISpent = spent;
      spent = { feasible: 0, project: 0, search: 0 };
      return taken;
    },
  };
}

export namespace watchSupportSolver {
  /** The programs that each kind of question solved. */
  export interface ISpent {
    /** Whether one line is borne. */
    readonly feasible: number;

    /** The nearest place that is borne. */
    readonly project: number;

    /** The farthest place along a direction. */
    readonly search: number;
  }

  /** A solver and what it spent. */
  export interface IWatched {
    readonly solver: IBoundedSupportSolver;

    /** Tell what was solved since the last time, and begin again. */
    readonly take: () => ISpent;
  }
}
