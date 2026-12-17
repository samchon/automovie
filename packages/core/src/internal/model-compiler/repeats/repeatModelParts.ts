import type {
  IAutoMovieArchetypeError,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { attemptModel } from "../attemptModel";
import { laidModelService } from "../laidModelService";
import type { IModelCoursePlace } from "./IModelCoursePlace";
import { copyModelEntry, type IModelCopy } from "./copyModelEntry";
import { placeModelCopies } from "./placeModelCopies";

/** A declaration's parts with every repeat written out. */
export interface IModelRepetition {
  /** The parts, each copy after the one before it. */
  readonly parts: readonly IAutoMovieModelElement[];

  /** The connections, with those that place repeated parts copied. */
  readonly connections: readonly IAutoMovieModelConnection[];

  /** The places of the copies, for their anchors only. */
  readonly frames: readonly IAutoMovieModelSite[];
}

/**
 * Write out each repeat as parts of their own, before any id is admitted.
 *
 * `replicate` of MuJoCo `da8449a12f` (`src/xml/xml_native_reader.cc`) copies
 * its elements before compiling, numbers them by a suffix and computes every
 * copy's frame from its number and not from the copy before it.
 *
 * @param errors Receives a finding for each repeat that cannot be built.
 */
export function repeatModelParts(
  declaration: IAutoMovieModelDeclaration,
  errors: IAutoMovieArchetypeError[],
): IModelRepetition {
  const { repeats = [], connections: declared = [] } = declaration;
  const frames: IAutoMovieModelSite[] = [];
  const taken: Set<string> = new Set();
  let parts: readonly IAutoMovieModelElement[] = declaration.parts;
  let connections: readonly IAutoMovieModelConnection[] = declared;
  for (const repeat of repeats)
    attemptModel(
      { declaration, errors },
      "parameter",
      repeat.parts.join(", "),
      repeat,
      (): void => {
        const group: readonly IAutoMovieModelElement[] = groupOf(repeat);
        const copies: readonly IModelCopy[] = placeCopies(repeat);
        const joined: ReadonlySet<string> = new Set(
          connections.map(({ child }): string => child.part),
        );
        const own = (connection: IAutoMovieModelConnection): boolean =>
          repeat.parts.includes(connection.child.part);
        const first: number = parts.indexOf(group[0]!);
        const copied: IAutoMovieModelElement[] = copies.flatMap(
          (copy: IModelCopy): IAutoMovieModelElement[] =>
            group.map((element): IAutoMovieModelElement => ({
              ...element,
              id: `${element.id}-${copy.index}`,
              shape: copyModelEntry(element.shape, copy),
            })),
        );
        const placed: IAutoMovieModelConnection[] = copies.flatMap(
          (copy: IModelCopy): IAutoMovieModelConnection[] => [
            // What no connection places stands on its copy's frame.
            ...group
              .filter(
                (element): boolean =>
                  !joined.has(element.id) && !placesItself(element),
              )
              .map(({ id }): IAutoMovieModelConnection => ({
                parent: { part: null, contact: copy.frame },
                child: { part: `${id}-${copy.index}` },
              })),
            ...connections
              .filter(own)
              .map((connection) => copyModelEntry(connection, copy)),
          ],
        );
        parts = [
          ...parts.slice(0, first),
          ...copied,
          ...parts.slice(first).filter((element) => !group.includes(element)),
        ];
        connections = [
          ...connections.filter((connection) => !own(connection)),
          ...placed,
        ];
      },
    );
  return { parts, connections, frames };

  /** The repeated parts, in the model's order. */
  function groupOf({
    parts: names,
  }: IAutoMovieModelRepeat): readonly IAutoMovieModelElement[] {
    if (names.length === 0) throw new Error("it repeats no part");
    for (const name of names) {
      if (taken.has(name)) throw new Error(`"${name}" is already repeated`);
      if (!declaration.parts.some(({ id }): boolean => id === name))
        throw new Error(`no part is named "${name}"`);
      taken.add(name);
    }
    return parts.filter(({ id }): boolean => names.includes(id));
  }

  /** Put a frame for each copy on the course. */
  function placeCopies(repeat: IAutoMovieModelRepeat): IModelCopy[] {
    const { first = 0, at = { part: null } } = repeat;
    if (!(Number.isSafeInteger(first) && first >= 0))
      throw new Error(`its first copy cannot be number ${first}`);
    const places: readonly IModelCoursePlace[] = placeModelCopies(repeat);
    const members: ReadonlySet<string> = new Set(repeat.parts);
    const base: string = `course of ${repeat.parts.join(", ")}`;
    frames.push({ id: base, kind: "surface", at });
    return places.map(
      ({ position, heading }: IModelCoursePlace, i: number): IModelCopy => {
        const index: number = first + i;
        const frame: string = `copy ${index} of ${repeat.parts.join(", ")}`;
        frames.push({
          id: frame,
          kind: "surface",
          at: {
            part: null,
            contact: base,
            offset: position,
            turn: { y: heading },
          },
        });
        const last: boolean = i === places.length - 1;
        return {
          parts: members,
          index,
          next: !last ? index + 1 : repeat.course.type === "line" ? null : first,
          frame,
        };
      },
    );
  }
}

/** Whether a part's own anchors place it. */
function placesItself(element: IAutoMovieModelElement): boolean {
  return (
    laidModelService({
      id: element.id,
      element,
      line: null,
      form: null,
      frame: null,
    }) !== null
  );
}
