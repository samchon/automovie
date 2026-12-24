import type {
  IAutoMovieResolvedStatement,
  IAutoMovieStagingWindow,
} from "@automovie/interface";

import type { ResolvedAtom } from "./ResolvedAtom";
import { mapStatement } from "./mapStatement";

/**
 * Put what a statement names beside the fields that name it.
 *
 * The names were found in the order of the fields, so one more walk over the same table
 * meets them again. A manner may name a group, which stands for many statements, so the
 * statements that a manner names are left out.
 */
export function listAtoms(
  { statement, frames, sets, coordinates, bodies, statements, moments }: IAutoMovieResolvedStatement,
): readonly ResolvedAtom[] {
  const atoms: ResolvedAtom[] = [];
  const next = {
    frame: 0,
    set: 0,
    coordinate: 0,
    body: 0,
    statement: 0,
    moment: 0,
  };
  mapStatement(statement, [], (
    { field: { type }, value, segments: path, owners },
  ): unknown => {
    const at = { path, owner: owners[owners.length - 1]! };
    const addCoordinate = (): number => atoms.push({ ...at, type: "coordinate", use: coordinates[next.coordinate++]! });
    const addMoment = (field: string): number => atoms.push({ ...at, path: [...path, field], type: "moment", moment: moments[next.moment++]! });
    switch (type) {
      case "frame":
        atoms.push({ ...at, type: "frame", index: next.frame, frame: frames[next.frame++]! });
        break;
      case "set": case "part":
        atoms.push({ ...at, type: "set", set: sets[next.set++]! });
        break;
      case "coordinate":
        addCoordinate();
        break;
      case "values":
        (value as readonly unknown[]).forEach((): number => addCoordinate());
        break;
      case "body":
        atoms.push({ ...at, type: "body", body: bodies[next.body++]! });
        break;
      case "statement":
        if (statement.type !== "manner")
          atoms.push({ ...at, type: "statement", statement: statements[next.statement++]! });
        break;
      case "moment":
        atoms.push({ ...at, type: "moment", moment: moments[next.moment++]! });
        break;
      case "interval": case "window": {
        // A single moment was written twice, once for either end.
        const single: boolean = (value as IAutoMovieStagingWindow).type === "moment";
        addMoment(single ? "at" : "from");
        addMoment(single ? "at" : "to");
        break;
      }
      // These fields hold plain values, or fields that the walk meets by themselves.
      case "bounds": case "directions": case "duration": case "list": case "measure": case "number": case "predicate":
      case "record": case "rotation": case "scalar": case "transform": case "union": case "until": case "value": case "vector":
        break;
    }
    return value;
  });
  return atoms;
}
