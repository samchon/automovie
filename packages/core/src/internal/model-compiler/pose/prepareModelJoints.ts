import type {
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieArticulatedRigReader,
  IAutoMovieConstraintError,
  IAutoMovieResult,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { ITravels } from "../../articulated-rig/ITravels";
import { couplingOrder } from "../../articulated-rig/couplingOrder";
import { prepareArticulatedRigBinding } from "../../articulated-rig/prepareArticulatedRigBinding";
import { prepareArticulatedRigReader } from "../../articulated-rig/prepareArticulatedRigReader";
import { prepareResolveTravels } from "../../articulated-rig/prepareResolveTravels";
import { createModelError } from "../createModelError";
import { rigCompiledModel } from "./rigCompiledModel";

/** The links by place, or the finding on the joint values. */
type Placed = IAutoMovieResult<
  readonly (IAutoMovieTransform | undefined)[],
  IAutoMovieArchetypeError,
  null
>;

/** Places the links at the joint values a caller sets. */
type Reader = (state: Readonly<Partial<Record<string, number>>>) => Placed;

/** A compiled model's joints, ready to be set. */
export interface IModelJoints {
  /** The place of each joint's link. */
  readonly links: ReadonlyMap<string, number>;

  /** The joint that carries each part. */
  readonly carriers: ReadonlyMap<string, string>;

  /** Places every link. */
  readonly read: Reader;

  /** Prepares the placing of some links and those that carry them. */
  readonly demand: (links: readonly number[]) => Reader;

  /** Every joint's value at an admitted state. */
  readonly travels: (
    state: Readonly<Partial<Record<string, number>>>,
  ) => ReadonlyMap<string, number>;
}

/** Prepare a model's joints as Core's articulated rig reads them. */
export function prepareModelJoints(
  archetype: string,
  affordances: readonly IAutoMovieAffordance[],
): IModelJoints {
  const binding = prepareArticulatedRigBinding(
    rigCompiledModel(archetype, affordances),
  );
  const rig: IAutoMovieArticulatedRigReader<string> =
    prepareArticulatedRigReader(binding);
  const links: Map<string, number> = new Map();
  const carriers: Map<string, string> = new Map();
  for (const { id, parts } of affordances) {
    const place: number | undefined = binding.places.get(id);
    if (place === undefined) continue;
    links.set(id, place);
    for (const part of parts ?? []) carriers.set(part, id);
  }

  /** The values by place, and the places in the order they were set. */
  function address(state: Readonly<Partial<Record<string, number>>>): {
    values: (number | undefined)[];
    order: number[];
  } {
    const values: (number | undefined)[] = [];
    const order: number[] = [];
    for (const [id, value] of Object.entries(state)) {
      const place: number | undefined = links.get(id);
      if (place === undefined || value === undefined) continue;
      values[place] = value;
      order.push(place);
    }
    return { values, order };
  }

  function demand(only?: readonly number[]): Reader {
    const reader: IAutoMovieArticulatedRigReader.IDemand = rig.demand(
      only?.map((place: number): string => binding.bones[place]!),
    );
    return (state): Placed => {
      const errors: IAutoMovieArchetypeError[] = [];
      for (const [id, value] of Object.entries(state))
        if (!links.has(id))
          errors.push(
            createModelError({
              kind: "articulation",
              archetype,
              axis: "articulation",
              value: id,
              feasible: { kind: "alternatives", values: [...links.keys()] },
              reason: `the model has no joint "${id}"`,
              fix: "name one of its joints",
            }),
          );
        else if (value !== undefined && !Number.isFinite(value))
          errors.push(
            createModelError({
              kind: "articulation",
              archetype,
              axis: id,
              value,
              reason: `"${id}" cannot travel ${value}`,
              fix: "set a finite value",
            }),
          );
      if (errors.length !== 0) return { success: false, value: null, errors };
      const { values, order } = address(state);
      const placed = reader.read([], undefined, values, order);
      return placed.success
        ? { success: true, value: placed.value }
        : { success: false, value: null, errors: placed.errors.map(translate) };
    };
  }

  /** A constraint finding of the rig as one on the model's joint. */
  function translate(
    source: IAutoMovieConstraintError,
  ): IAutoMovieArchetypeError {
    const axis: string =
      [...links.keys()].find((id: string): boolean =>
        source.path.endsWith(`[${JSON.stringify(id)}]`),
      ) ?? source.path;
    return createModelError({
      kind: "articulation",
      archetype,
      axis,
      value: source.value,
      feasible: source.feasible ?? null,
      reason: source.reason,
      fix: source.fix,
      source,
    });
  }

  let resolve: ITravels | undefined;
  function travels(
    state: Readonly<Partial<Record<string, number>>>,
  ): ReadonlyMap<string, number> {
    if (resolve === undefined) {
      const { resolution, leaders } = couplingOrder(
        binding.ordered,
        binding.places,
      );
      resolve = prepareResolveTravels(
        resolution,
        binding.ordered,
        binding.bones,
        leaders,
        [],
      );
    }
    const { values, order } = address(state);
    const resolved: ReturnType<ITravels> = resolve(values, order);
    if (!resolved.success) throw new Error(resolved.errors[0]!.reason);
    return new Map(
      [...links].map(([id, place]): [string, number] => [
        id,
        resolved.value[place]!,
      ]),
    );
  }
  return { links, carriers, read: demand(), demand, travels };
}
