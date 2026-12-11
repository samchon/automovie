import type {
  IAutoMovieAffordance,
  IAutoMovieBodyContact,
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import type { AutoMovieArchetypeFracture } from "../../core/AutoMovieArchetypeFracture";
import type { AutoMovieArchetypeFriction } from "../../core/AutoMovieArchetypeFriction";
import type { IAutoMovieArchetypeError } from "@automovie/interface";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import type { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";
import type { IFractureEnergyInsufficient } from "./IFractureEnergyInsufficient";
import type { IFractureEnergySufficient } from "./IFractureEnergySufficient";
import { fractureEnergyArchetype } from "./fractureEnergyArchetype";
import { ofMassArchetype } from "./ofMassArchetype";
import { sumArchetypeMassArithmetic } from "./sumArchetypeMassArithmetic";

/** Split an archetype's rest record by a hit. */
export function splitFractureArchetype<Id extends string, Dimension extends string>(
  rest: AutoMovieArchetype.IProps<Id, Dimension>,
  hit: AutoMovieArchetypeFracture.IHit,
): AutoMovieArchetypeFracture.IBroken<Id, Dimension> | null {
  if (hit.energy < 0)
    throw createArchetypeError({
      kind: "parameter",
      archetype: rest.archetype,
      axis: "energy",
      value: hit.energy,
      feasible: { kind: "range", minimum: 0, maximum: null, unit: "J" },
      reason: "a hit needs nonnegative kinetic energy",
      fix: "give an energy at least zero",
    });

  const threshold: number | undefined = rest.contact?.fracture;
  if (rest.fractures.length === 0 || threshold === undefined) return null;

  if (threshold <= 0)
    throw createArchetypeError({
      kind: "parameter",
      archetype: rest.archetype,
      axis: "fracture",
      value: threshold,
      feasible: null,
      reason: "a fracture threshold needs positive energy",
      fix: "give the object's fracture threshold a value above zero joules",
    });
  if (hit.energy < threshold) return null;

  // A piece declares no fracture set, so it carries no threshold either.
  const contact: IAutoMovieBodyContact = { ...(rest.contact ?? {}) };
  delete contact.fracture;
  function record<I extends string>(
    id: string,
    keep: ReadonlySet<string>,
    affordances: (IAutoMovieAffordance & { id: I })[],
  ): AutoMovieArchetype.IProps<I, Dimension> {
    const parts: IAutoMovieModelPart[] = rest.parts.filter(
      (p: IAutoMovieModelPart): boolean => keep.has(p.id),
    );
    const masses: number[] = parts.map((p: IAutoMovieModelPart): number => {
      const value: number | undefined = rest.masses[p.id];
      if (value === undefined || value < 0)
        throw massRefusal(
          rest.archetype,
          value,
          `part ${p.id} needs its own nonnegative mass`,
        );
      return value;
    });
    const mass: number = sumArchetypeMassArithmetic(masses);
    if (mass <= 0 || Math.abs(mass) === Infinity)
      throw massRefusal(
        rest.archetype,
        mass,
        `piece ${id} needs positive mass without overflow before its mass properties are computed`,
      );
    return {
      ...rest,
      id,
      parts,
      affordances,
      properties: ofMassArchetype(
        parts,
        mass,
        {},
        rest.masses,
        rest.cells,
      ),
      cells: new Map(
        [...(rest.cells ?? [])].filter(
          ([part]: [string, AutoMovieArchetypeConvexCell.ICell]): boolean =>
            keep.has(part),
        ),
      ),
      surfaces: Object.fromEntries(
        parts
          .filter(
            (p: IAutoMovieModelPart): boolean =>
              rest.surfaces[p.id] !== undefined,
          )
          .map(
            (
              p: IAutoMovieModelPart,
            ): [string, AutoMovieArchetypeFriction.Material] => [
              p.id,
              rest.surfaces[p.id]!,
            ],
          ),
      ),
      contact,
      spans: rest.spans.filter(
        (s: AutoMovieArchetypeSpan.ISpan): boolean =>
          keep.has(s.id) &&
          (s.from.part === undefined || keep.has(s.from.part)) &&
          (s.to.part === undefined || keep.has(s.to.part)),
      ),
      fractures: [],
      masses: Object.fromEntries(
        parts.map((p: IAutoMovieModelPart): [string, number] => [
          p.id,
          rest.masses[p.id]!,
        ]),
      ),
    };
  }
  const broken: Set<string> = new Set(
    rest.fractures.flatMap(
      (s: AutoMovieArchetypeFracture.ISet): readonly string[] => s.parts,
    ),
  );
  /**
   * One declared fragment's identity and independently built rest record.
   */
  type FragmentRecord = {
    id: string;
    props: AutoMovieArchetype.IProps<Id, Dimension>;
  };
  const fragments: FragmentRecord[] = rest.fractures.map(
    (s: AutoMovieArchetypeFracture.ISet): FragmentRecord => ({
      id: s.id,
      props: record<Id>(
        `${rest.id}/${s.id}`,
        new Set(s.parts),
        carried(rest, s),
      ),
    }),
  );
  const total: number = sumArchetypeMassArithmetic(
    fragments.map((f: FragmentRecord): number => f.props.properties.mass),
  );
  if (total <= 0 || Math.abs(total) === Infinity)
    throw massRefusal(
      rest.archetype,
      total,
      "departing fragments need a positive total mass without overflow",
    );

  const velocity: IAutoMovieVector3 = {
    x: hit.momentum.x / total,
    y: hit.momentum.y / total,
    z: hit.momentum.z / total,
  };
  if (
    Math.max(
      Math.abs(velocity.x),
      Math.abs(velocity.y),
      Math.abs(velocity.z),
    ) === Infinity
  )
    throw createArchetypeError({
      kind: "parameter",
      archetype: rest.archetype,
      axis: "momentum",
      value: hit.momentum,
      feasible: null,
      reason: "the departing mass cannot carry a representable velocity",
      fix: "give a momentum whose velocity is representable for the departing mass",
    });

  const energy: IFractureEnergySufficient | IFractureEnergyInsufficient =
    fractureEnergyArchetype(hit.energy, total, hit.momentum);
  if (!energy.sufficient)
    throw createArchetypeError({
      kind: "parameter",
      archetype: rest.archetype,
      axis: "energy",
      value: hit.energy,
      feasible:
        energy.minimum === null
          ? null
          : {
              kind: "range",
              minimum: energy.minimum,
              maximum: null,
              unit: "J",
            },
      reason:
        "the fragment momentum needs more kinetic energy than the hit supplies",
      fix: "give a physically consistent energy and momentum for the departing mass",
    });

  const kept: Set<string> = new Set(
    rest.parts
      .map((p: IAutoMovieModelPart): string => p.id)
      .filter((id: string): boolean => !broken.has(id)),
  );
  const departed: Set<string> = new Set(
    fragments.flatMap((f: FragmentRecord): Id[] =>
      f.props.affordances.map(
        (a: IAutoMovieAffordance & { id: Id }): Id => a.id,
      ),
    ),
  );
  return {
    remainder:
      kept.size === 0
        ? null
        : record<Id>(rest.id, kept, remaining(rest, kept, departed)),
    fragments: fragments.map(
      (f: FragmentRecord): AutoMovieArchetypeFracture.IFragment<Dimension, Id> => ({
        ...f,
        velocity: { ...velocity },
      }),
    ),
  };
}

/**
   * Refuse unsupported mass before the shared mass-property arithmetic sees it.
   */
function massRefusal(
  archetype: string,
  value: number | undefined,
  reason: string,
): IAutoMovieArchetypeError {
  return createArchetypeError({
    kind: "parameter",
    archetype,
    axis: "fractureMass",
    value,
    feasible: null,
    reason,
    fix: "supply each part's nonnegative mass and positive piece totals",
  });
}

/**
   * Contacts not transferred to fragments, retaining only surviving part
   * bindings and detaching ride/follow references outside the remainder.
   *
   * @param rest The archetype's rest record.
   * @param kept The remainder's parts.
   * @param departed The contacts already owned by a fragment.
   * @returns The kept contacts, in the rest record's order.
   */
function remaining<Id extends string, Dimension extends string>(
  rest: AutoMovieArchetype.IProps<Id, Dimension>,
  kept: ReadonlySet<string>,
  departed: ReadonlySet<string>,
): (IAutoMovieAffordance & { id: Id })[] {
  const ids: Set<string> = new Set(
    rest.affordances
      .filter(
        (a: IAutoMovieAffordance): boolean =>
          !departed.has(a.id) &&
          (a.materialPart === undefined || kept.has(a.materialPart)) &&
          (a.parts === undefined ||
            a.parts.length === 0 ||
            a.parts.some((p: string): boolean => kept.has(p))),
      )
      .map((a: IAutoMovieAffordance): string => a.id),
  );
  return rest.affordances
    .filter((a: IAutoMovieAffordance & { id: Id }): boolean => ids.has(a.id))
    .map(
      (
        a: IAutoMovieAffordance & { id: Id },
      ): IAutoMovieAffordance & { id: Id } => {
        const detached: IAutoMovieAffordance & { id: Id } = { ...a };
        if (a.parts !== undefined)
          detached.parts = a.parts.filter((p: string): boolean =>
            kept.has(p),
          );
        if (a.rides !== undefined && !ids.has(a.rides)) delete detached.rides;
        if (a.follows !== undefined && !ids.has(a.follows.id))
          delete detached.follows;
        return detached;
      },
    );
}

/**
   * Keep declared static contacts and wholly departing articulations, then
   * their riding contacts.
   */
function carried<Id extends string, Dimension extends string>(
  rest: AutoMovieArchetype.IProps<Id, Dimension>,
  set: AutoMovieArchetypeFracture.ISet,
): (IAutoMovieAffordance & { id: Id })[] {
  const parts: Set<string> = new Set(set.parts);
  const ids: Set<string> = new Set(set.affordances ?? []);
  const elsewhere: Set<string> = new Set(
    rest.fractures.flatMap(
      (other: AutoMovieArchetypeFracture.ISet): readonly string[] =>
        other === set ? [] : (other.affordances ?? []),
    ),
  );
  for (const a of rest.affordances) {
    const bound: readonly string[] = a.parts ?? [];
    const materialHere: boolean =
      a.materialPart !== undefined && parts.has(a.materialPart);
    if (
      ids.has(a.id) &&
      (!bound.every((p: string): boolean => parts.has(p)) ||
        (a.materialPart !== undefined && !materialHere))
    )
      throw new Error(
        `fracture set ${set.id} carries contact ${a.id} bound outside its parts`,
      );
    if (
      !elsewhere.has(a.id) &&
      (materialHere || bound.length > 0) &&
      bound.every((p: string): boolean => parts.has(p))
    )
      ids.add(a.id);
  }
  for (let changed: boolean = true; changed; ) {
    changed = false;
    for (const a of rest.affordances) {
      const parent: string | undefined = a.rides ?? a.follows?.id;
      if (
        !ids.has(a.id) &&
        !elsewhere.has(a.id) &&
        a.materialPart === undefined &&
        (a.parts?.length ?? 0) === 0 &&
        parent !== undefined &&
        ids.has(parent)
      ) {
        ids.add(a.id);
        changed = true;
      }
    }
  }
  return rest.affordances
    .filter((a: IAutoMovieAffordance & { id: Id }): boolean => ids.has(a.id))
    .map(
      (
        a: IAutoMovieAffordance & { id: Id },
      ): IAutoMovieAffordance & { id: Id } => {
        const detached: IAutoMovieAffordance & { id: Id } = { ...a };
        if (a.rides !== undefined && !ids.has(a.rides)) delete detached.rides;
        if (a.follows !== undefined && !ids.has(a.follows.id))
          delete detached.follows;
        return detached;
      },
    );
}
