import type {
  IAutoMovieArchetypeError,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelPhysics,
  IAutoMovieModelRepeat,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { attemptModel } from "../attemptModel";
import { laidModelService } from "../laidModelService";
import { copyModelEntry, type IModelCopy } from "./copyModelEntry";
import {
  frameModelCopies,
  type IModelCourse,
  type ModelCopyPlace,
} from "./frameModelCopies";
import { type IModelCopyEnds, nameModelCopies } from "./nameModelCopies";
import { numberModelCopies } from "./numberModelCopies";

/** A declaration with every repeat written out. */
export interface IModelRepetition {
  /** The declaration with its parts, connections, joints, sites and mass. */
  readonly declaration: IAutoMovieModelDeclaration;

  /** The places of the copies, for their anchors only. */
  readonly frames: readonly IAutoMovieModelSite[];
}

/**
 * Write out each repeat as parts, joints and sites of their own, before any id is
 * admitted.
 *
 * `replicate` of MuJoCo `da8449a12f` (`src/xml/xml_native_reader.cc`) copies
 * its elements before compiling, numbers them by a separator and a suffix and
 * attaches each copy by a frame of its own inside the enclosing one. The frame
 * after the last copy is the one its loop leaves behind, and the end that
 * `linspace` of NumPy `0532af47d6` (`numpy/_core/function_base.py`) leaves out.
 *
 * @param errors Receives a finding for each repeat that cannot be built.
 */
export function repeatModelParts(
  declaration: IAutoMovieModelDeclaration,
  errors: IAutoMovieArchetypeError[],
): IModelRepetition {
  const { repeats = [] } = declaration;
  if (repeats.length === 0) return { declaration, frames: [] };
  const frames: IAutoMovieModelSite[] = [];
  const ends: Map<string, IModelCopyEnds> = new Map();
  const joints: IAutoMovieModelJoint[] = [...(declaration.joints ?? [])];
  const sites: IAutoMovieModelSite[] = [...(declaration.sites ?? [])];
  let parts: readonly IAutoMovieModelElement[] = declaration.parts;
  let connections: readonly IAutoMovieModelConnection[] =
    declaration.connections ?? [];
  let physics: IAutoMovieModelPhysics | null = declaration.physics;
  repeats.forEach((repeat: IAutoMovieModelRepeat, number: number): void => {
    const ids: readonly string[] = [
      ...(repeat.parts ?? []),
      ...[...(repeat.joints ?? []), ...(repeat.sites ?? [])].map(
        ({ id }): string => id,
      ),
    ];
    attemptModel(
      { declaration, errors },
      "parameter",
      ids.join(", "),
      repeat,
      (): void => {
        if (ids.length === 0) throw new Error("it repeats nothing");
        const group: readonly IAutoMovieModelElement[] = groupOf(repeat);
        const copies: readonly IModelCopy[] = placeCopies(repeat, number);
        for (const { id } of group)
          ends.set(id, {
            first: copies[0]!.suffix,
            last: copies[copies.length - 1]!.suffix,
            all: copies.map(({ suffix }): string => suffix),
          });
        physics = weigh(repeat, copies.length);
        for (const copy of copies) {
          joints.push(...copyModelEntry(repeat.joints ?? [], copy));
          sites.push(...copyModelEntry(repeat.sites ?? [], copy));
        }
        if (group.length > 0) write(group, copies);
      },
    );
  });
  return {
    declaration: nameModelCopies(
      { ...declaration, parts, connections, joints, sites, physics },
      ends,
    ),
    frames: nameModelCopies(frames, ends),
  };

  /** The repeated parts, in the model's order. */
  function groupOf({
    parts: names = [],
  }: IAutoMovieModelRepeat): readonly IAutoMovieModelElement[] {
    for (const name of names) {
      if (ends.has(name)) throw new Error(`"${name}" is already repeated`);
      if (!declaration.parts.some(({ id }): boolean => id === name))
        throw new Error(`no part is named "${name}"`);
    }
    return parts.filter(({ id }): boolean => names.includes(id));
  }

  /** Put a frame for each copy on the course. */
  function placeCopies(
    repeat: IAutoMovieModelRepeat,
    number: number,
  ): IModelCopy[] {
    const {
      at = { part: null },
      separator = "-",
      tail = "",
      contactTail = "",
    } = repeat;
    const end = (index: number): string => `${separator}${index}${tail}`;
    const { places, after }: IModelCourse = frameModelCopies(repeat);
    const numbers: readonly number[] = numberModelCopies(repeat, places.length);
    const base: string = `course ${number}`;
    const put = (id: string, place: ModelCopyPlace): string => {
      frames.push({
        id,
        kind: "surface",
        at: { part: null, contact: base, ...place },
      });
      return id;
    };
    frames.push({ id: base, kind: "surface", at });
    const stands: readonly string[] = places.map(
      (place: ModelCopyPlace, i: number): string =>
        put(`copy ${numbers[i]!} on ${base}`, place),
    );
    const beyond: string | null =
      after === null
        ? null
        : after === "first"
          ? stands[0]!
          : put(`after ${base}`, after);
    return places.map((_: ModelCopyPlace, i: number): IModelCopy => {
      const index: number = numbers[i]!;
      const next: number | null =
        numbers[i + 1] ?? (after === "first" ? numbers[0]! : null);
      return {
        parts: new Set(repeat.parts),
        contacts: new Set(
          [...(repeat.joints ?? []), ...(repeat.sites ?? [])].map(
            ({ id }): string => id,
          ),
        ),
        ending: `${index}${contactTail}`,
        suffix: end(index),
        next:
          next === null
            ? null
            : { ending: `${next}${contactTail}`, suffix: end(next) },
        frame: stands[i]!,
        after: stands[i + 1] ?? beyond,
        base,
        place: i,
        count: places.length,
      };
    });
  }

  /** Add the mass the model has for each copy. */
  function weigh(
    { mass }: IAutoMovieModelRepeat,
    count: number,
  ): IAutoMovieModelPhysics | null {
    if (mass === undefined) return physics;
    if (physics === null)
      throw new Error("a model without physics has no mass for its copies");
    const { physics: stated } = declaration;
    if (
      stated?.mass !== undefined ||
      stated?.massPer !== undefined ||
      stated?.density !== undefined
    )
      throw new Error("its model already states a mass or a density");
    return { ...physics, mass: (physics.mass ?? 0) + count * mass };
  }

  /** Write the copies in the place of the parts they repeat. */
  function write(
    group: readonly IAutoMovieModelElement[],
    copies: readonly IModelCopy[],
  ): void {
    const own = ({ child }: IAutoMovieModelConnection): boolean =>
      group.some(({ id }): boolean => id === child.part);
    const joining: readonly IAutoMovieModelConnection[] =
      connections.filter(own);
    const free: readonly IAutoMovieModelElement[] = group.filter(
      (element): boolean =>
        !joining.some(({ child }): boolean => child.part === element.id) &&
        !placesItself(element),
    );
    const first: number = parts.indexOf(group[0]!);
    parts = [
      ...parts.slice(0, first),
      ...copies.flatMap((copy: IModelCopy): IAutoMovieModelElement[] =>
        group.map((element): IAutoMovieModelElement => ({
          ...element,
          id: `${element.id}${copy.suffix}`,
          shape: copyModelEntry(element.shape, copy),
        })),
      ),
      ...parts.slice(first).filter((element) => !group.includes(element)),
    ];
    connections = [
      ...connections.filter((connection) => !own(connection)),
      ...copies.flatMap((copy: IModelCopy): IAutoMovieModelConnection[] => [
        // What no connection places stands on its copy's frame.
        ...free.map(({ id }): IAutoMovieModelConnection => ({
          parent: { part: null, contact: copy.frame },
          child: { part: `${id}${copy.suffix}` },
        })),
        ...copyModelEntry(joining, copy),
      ]),
    ];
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
