import type {
  IAutoMovieModelCoupling,
  IAutoMovieRigCoordinate,
  IAutoMovieRigCoupling,
} from "@automovie/interface";

import { writeJointLaw } from "../articulated-rig/writeJointLaw";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { driverLimit } from "../model-runtime/driverLimit";
import { formulaRows } from "../model-runtime/formulaRows";
import { renameCoupling } from "../model-runtime/renameCoupling";
import type { IAssemblyNames } from "./IAssemblyNames";
import { measureAssemblyCoupling } from "./measureAssemblyCoupling";

type Path = readonly (string | number)[];

/**
 * A coupling of an assembly as its rig has it, in the names of its subtree.
 *
 * A stroke becomes a sum. A formula becomes a table over the range of its leader, and so does
 * a mechanism, which is measured at rest.
 *
 * @param names What the names of the assembly stand for, its shares among the coordinates.
 * @returns The coupling, or null where it is told and left out.
 */
export function stateAssemblyCoupling(
  coupling: IAutoMovieModelCoupling,
  names: IAssemblyNames,
  path: Path,
  issues: ModelIssues,
): IAutoMovieRigCoupling | null {
  const { id } = coupling;
  switch (coupling.type) {
    case "latch":
      return {
        ...coupling,
        locked: at(coupling.locked, [...path, "locked"]),
        by: at(coupling.by, [...path, "by"]),
      };
    case "loop":
      return renameCoupling(
        coupling,
        (name) => names.end(name) ?? lack("link or site", name, path),
        id,
      );
    case "sum": {
      let invalidCount: boolean = false;
      for (const [i, term] of coupling.terms.entries()) {
        if (term.count && !(Number.isSafeInteger(term.factor) && term.factor > 0)) {
          issues.tell(
            "model.assembly",
            "range",
            [...path, "terms", i, "factor"],
            "A counted coupling factor must be a positive safe integer.",
            term.factor,
          );
          invalidCount = true;
        }
      }
      if (invalidCount) return null;
      return renamed(coupling);
    }
    case "table":
    case "rod":
    case "swing":
      return renamed(coupling);
    case "stroke": {
      const [leader, follower] = [coupling.leader, coupling.follower].map(single);
      const whole: number | undefined = names.range(leader!)?.[1];
      const way: number | undefined = coupling.travel ??
        names.range(follower!)?.[1];
      if (!whole || way === undefined)
        throw new RangeError(`The stroke of ${coupling.follower.of} needs the whole travel of ${coupling.leader.of} and its own way`);
      return writeJointLaw(
        id,
        {
          id: follower!,
          reversible: false,
          terms: [{ type: "ratio", id: leader!, ratio: driverLimit(way, whole) }],
        },
        coupling.holds !== undefined,
      );
    }
    case "formula": {
      const { value, within, holds } = coupling;
      const leader: string = single(coupling.leader);
      const range: readonly [number, number] | null = names.range(leader);
      if (range === null || range[0] >= range[1])
        throw new RangeError(`${coupling.leader.of} leads by a formula and must be a joint or a channel with a range`);
      return {
        type: "table",
        id,
        leader: { of: leader },
        follower: at(coupling.follower, path),
        rows: formulaRows({ value, within }, range),
        ...(holds && { holds }),
      };
    }
    case "linkage":
    case "passing":
    case "pickup": {
      const [leader, follower] = [coupling.leader, coupling.follower].map(single);
      return {
        type: "table",
        id,
        leader: { of: leader! },
        follower: { of: follower! },
        rows: measureAssemblyCoupling(coupling, leader!, follower!, names, (reason) =>
          issues.tell("model.assembly", "range", path, reason, follower!)),
        ...(coupling.holds && { holds: coupling.holds }),
      };
    }
    case "line":
      issues.warn(
        "model.assembly",
        "unsupported",
        path,
        `The line coupling "${id}" is left out, because a part-model has no lines.`,
        id,
        "State the coupling as a table, or as a linkage between two sites.",
      );
      return null;
  }

  function lack(what: string, name: string, place: Path): never {
    return issues.fail(
      "model.assembly",
      "reference",
      place,
      `The assembly has no ${what} "${name}" for the coupling "${id}".`,
      name,
    );
  }

  function coordinate(name: string, place: Path): string {
    return names.coordinate(name) ??
      lack("joint, share or channel", name, place);
  }

  function renamed(row: IAutoMovieRigCoupling): IAutoMovieRigCoupling {
    const name = (one: string): string => coordinate(one, path);
    return renameCoupling(row, name, id, name, names.axis);
  }

  function at(one: IAutoMovieRigCoordinate, place: Path): IAutoMovieRigCoordinate {
    const axis: string | undefined = one.axis ?? names.axis?.(one.of);
    return { ...one, of: coordinate(one.of, place), ...(axis !== undefined && { axis }) };
  }

  /** A joint of one axis or a channel, which alone have a range to go by. */
  function single({ of, axis = names.axis?.(of) }: IAutoMovieRigCoordinate): string {
    if (axis !== undefined)
      throw new RangeError(`${of} is read by its axis ${axis}, and a ${coupling.type} needs a joint of one axis or a channel`);
    return coordinate(of, path);
  }
}
