import type {
  IAutoMovieMotionHumanAttribute,
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanEnsemblePlaces,
  IAutoMovieMotionHumanEnsemblePreset,
  IAutoMovieMotionHumanEnsembleRolePick,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieProficiency,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanSkill } from "../../skill/internal/HumanSkill";
import { HUMAN_ATTRIBUTE_EFFECTS } from "../../internal/ensemble/HUMAN_ATTRIBUTE_EFFECTS";
import { HUMAN_ENSEMBLE_PRESETS } from "../../internal/ensemble/HUMAN_ENSEMBLE_PRESETS";
import { HumanAttribute } from "./HumanAttribute";
import { HumanFormation } from "./HumanFormation";

/*
 * How an ensemble's members are resolved from its input (`HumanEnsemble`):
 * each member's attributes and proficiency drawn from the group's distributions
 * by its own keys, its body drawn from the pool, its place its formation slot
 * at second 0 or the place given, then the roles filled in the order given from
 * the members each pick names, and each member's detail read once its role is
 * known.
 */
export namespace HumanEnsembleMembers {
  /*
   * Resolve an ensemble's members, as `HumanEnsemble` documents.
   * Parameter input: The ensemble.
   * Parameter read: Reads a guide's placed root, when the formation follows a
   * guide.
   * Returns: The ensemble.
   * When the count, the pool, a distribution, a role or
   * a place cannot be met, naming the ensemble and the axis.
   */
  export function resolve(
    input: IAutoMovieMotionHumanEnsemble.IInput,
    read?: IAutoMovieMotionHumanFormation.Reader,
  ): IAutoMovieMotionHumanEnsemble.IEnsemble {
    function refuse(
      axis: string,
      value: unknown,
      reason: string,
      fix: string,
      feasible?: IAutoMovieMotionHumanRefusal.IFeasible,
    ): never {
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `${input.id}.${axis}`,
        value,
        ...(feasible === undefined ? {} : { feasible }),
        reason,
        fix,
      });
    }
    if (input.count <= 0)
      refuse(
        "count",
        input.count,
        "an ensemble has a positive whole number of members",
        "give a positive count",
      );
    if (input.bodies.length === 0)
      refuse(
        "bodies",
        0,
        "an ensemble's body pool is empty",
        "give at least one body",
      );
    if (input.formation !== undefined && input.places !== undefined)
      refuse(
        "places",
        input.places,
        "an ensemble uses a formation or places",
        "give only one source of member placement",
      );
    const formation: IAutoMovieMotionHumanFormation | undefined =
      input.formation === undefined
        ? undefined
        : HumanFormation.create(input.formation);
    const prepared: HumanFormation.IPrepared | undefined =
      formation === undefined ? undefined : HumanFormation.prepare(formation);
    if (
      formation !== undefined &&
      HumanFormation.count(formation) < input.count
    )
      refuse(
        "formation",
        HumanFormation.count(formation),
        `the formation holds ${HumanFormation.count(formation)} slots for ${input.count} members`,
        "give the formation a slot for every member",
        { kind: "range", minimum: input.count, maximum: null, unit: "" },
      );
    const placement: Placement =
      prepared === undefined
        ? normalizePlaces(input, refuse)
        : { type: "formation", prepared };

    // The distributions: the preset's rows, overridden by the input's.
    const preset: IAutoMovieMotionHumanEnsemblePreset | undefined =
      input.preset === undefined
        ? undefined
        : HUMAN_ENSEMBLE_PRESETS[input.preset];
    const distributions: Partial<
      Record<
        IAutoMovieMotionHumanAttribute.Name,
        IAutoMovieMotionHumanAttribute.IDistribution
      >
    > = {
      ...(preset?.attributes ?? {}),
      ...(input.attributes ?? {}),
    };
    const proficiency: IAutoMovieMotionHumanAttribute.IDistribution =
      input.proficiency ??
        preset?.proficiency ?? { mean: HumanSkill.LEVELS.trained, spread: 0 };

    // Each member's own draws, keyed by its index.
    const drawn: IAutoMovieMotionHumanEnsemble.IMember[] = [];
    for (let index: number = 0; index < input.count; ++index) {
      const subject: string = `${input.id}.${index}`;
      const attributes: Partial<
        Record<IAutoMovieMotionHumanAttribute.Name, number>
      > = {};
      for (const name of HumanAttribute.NAMES) {
        const d: IAutoMovieMotionHumanAttribute.IDistribution | undefined =
          distributions[name];
        if (d !== undefined)
          attributes[name] = HumanAttribute.draw(
            input.seed,
            input.id,
            index,
            name,
            d,
          );
      }
      const p: number = HumanAttribute.draw(
        input.seed,
        input.id,
        index,
        "proficiency",
        proficiency,
      );
      const axes: Partial<Record<IAutoMovieProficiency.Axis, number>> = {};
      if (attributes.discipline !== undefined)
        for (const axis of HUMAN_ATTRIBUTE_EFFECTS.discipline.axes)
          axes[axis] = attributes.discipline;
      const pool: number = Math.min(
        input.bodies.length - 1,
        Math.floor(
          HumanAttribute.stream(input.seed, input.id, index, "body").float(0) *
            input.bodies.length,
        ),
      );
      const slot: IAutoMovieMotionHumanFormation.ILocal | null =
        formation === undefined ? null : HumanFormation.local(formation, index);
      const place: IAutoMovieMotionHumanEnsemble.IPlace =
        placement.type === "formation"
          ? placeOf(placement.prepared.slot(index)(0, read))
          : placement.type === "rule"
            ? placement.read(index)
            : (placement.values[index] ??
              refuse(
                "places",
                placement.values.length,
                `${placement.values.length} places for ${input.count} members`,
                "give a place for every member",
              ));
      drawn.push({
        index,
        subject,
        role: null,
        body: input.bodies[pool]!,
        pool,
        attributes,
        proficiency:
          Object.keys(axes).length === 0
            ? { type: "continuous", p }
            : { type: "continuous", p, axes },
        place,
        slot,
        detail: "full",
        prop: (name: string): string => `${subject}.${name}`,
      });
    }

    // Roles in the order given, each from the members its pick names that no earlier role took.
    const roled: (string | null)[] = drawn.map((): string | null => null);
    for (const [role, spec] of Object.entries(input.roles ?? {})) {
      const free: IAutoMovieMotionHumanEnsemble.IMember[] = drawn.filter(
        (m: IAutoMovieMotionHumanEnsemble.IMember): boolean =>
          roled[m.index] === null,
      );
      const pick: IAutoMovieMotionHumanEnsembleRolePick | undefined =
        normalizePick(spec.pick);
      const candidates: IAutoMovieMotionHumanEnsemble.IMember[] =
        pick?.type === "indices"
          ? pick.indices.map(
              (
                i: number,
                k: number,
                all: readonly number[],
              ): IAutoMovieMotionHumanEnsemble.IMember =>
                drawn[i] !== undefined &&
                roled[i] === null &&
                all.indexOf(i) === k
                  ? drawn[i]!
                  : refuse(
                      `roles.${role}.pick`,
                      i,
                      `member ${i} does not exist, already has a role or is picked twice`,
                      "pick distinct free members by index",
                    ),
            )
          : pick?.rank === "front"
            ? free.filter(
                (m: IAutoMovieMotionHumanEnsemble.IMember): boolean =>
                  m.slot === null || m.slot.rank === 0,
              )
            : pick?.rank === "rear"
              ? free
                  .filter(
                    (m: IAutoMovieMotionHumanEnsemble.IMember): boolean =>
                      m.slot === null ||
                      m.slot.rank ===
                        (formation === undefined
                          ? 0
                          : HumanFormation.rear(formation, m.slot.block)),
                  )
                  .reverse()
              : pick?.rank === "flank"
                ? flank(free, formation)
                : free;
      if (spec.count < 0 || spec.count > candidates.length)
        refuse(
          `roles.${role}`,
          spec.count,
          `the role ${role} asks ${spec.count} members and ${candidates.length} can take it`,
          "ask no more members than the pick offers",
          { kind: "range", minimum: 0, maximum: candidates.length, unit: "" },
        );
      for (const m of candidates.slice(0, spec.count)) roled[m.index] = role;
    }

    // Each member with its role, and its detail read once the role is known.
    const members: IAutoMovieMotionHumanEnsemble.IMember[] = drawn.map(
      (m: IAutoMovieMotionHumanEnsemble.IMember): IAutoMovieMotionHumanEnsemble.IMember => {
        const role: string | null = roled[m.index]!;
        return {
          ...m,
          role,
          detail:
            input.detail === undefined
              ? m.detail
              : input.detail({
                  index: m.index,
                  role,
                  block: m.slot?.block ?? null,
                  rank: m.slot?.rank ?? null,
                }),
        };
      },
    );
    return { input, members };
  }
}

interface IFormationPlacement {
  type: "formation";
  prepared: HumanFormation.IPrepared;
}

type Placement = IFormationPlacement | IAutoMovieMotionHumanEnsemblePlaces;

type Refuse = (
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
) => never;

function normalizePlaces(
  input: IAutoMovieMotionHumanEnsemble.IInput,
  refuse: Refuse,
): IAutoMovieMotionHumanEnsemblePlaces {
  const places: IAutoMovieMotionHumanEnsemble.IPlacesInput | undefined =
    input.places;
  if (places === undefined)
    return refuse(
      "places",
      undefined,
      "an ensemble needs a formation or places",
      "give a formation or places",
    );
  if (typeof places === "function")
    return {
      type: "rule",
      read: (index: number): IAutoMovieMotionHumanEnsemble.IPlace =>
        places.call(input, index),
    };
  // A bare list is the list shorthand; a list declares no tag.
  return "type" in places ? places : { type: "list", values: places };
}

function normalizePick(
  input: IAutoMovieMotionHumanEnsemble.RolePickInput | undefined,
): IAutoMovieMotionHumanEnsembleRolePick | undefined {
  if (input === undefined) return undefined;
  if (typeof input === "string") return { type: "rank", rank: input };
  // A bare index list is the indices shorthand; a list declares no tag.
  return "type" in input ? input : { type: "indices", indices: input };
}

/*
 * A slot as a starting place.
 */
function placeOf(
  slot: IAutoMovieMotionHumanFormation.ISlot,
): IAutoMovieMotionHumanEnsemble.IPlace {
  return { at: slot.at, yaw: slot.heading };
}

/*
 * The free members on a flank: file 0 first, then the last file of each block;
 * without a formation, the first and the last.
 */
function flank(
  free: readonly IAutoMovieMotionHumanEnsemble.IMember[],
  formation: IAutoMovieMotionHumanFormation | undefined,
): IAutoMovieMotionHumanEnsemble.IMember[] {
  if (formation === undefined)
    return free.length < 2 ? [...free] : [free[0]!, free[free.length - 1]!];
  // Each block's last file among its free members.
  const last: number[] = [];
  for (const m of free)
    if (m.slot !== null)
      last[m.slot.block] = Math.max(last[m.slot.block] ?? 0, m.slot.file);
  return [
    ...free.filter(
      (m: IAutoMovieMotionHumanEnsemble.IMember): boolean => m.slot?.file === 0,
    ),
    ...free.filter(
      (m: IAutoMovieMotionHumanEnsemble.IMember): boolean =>
        m.slot !== null &&
        m.slot.file !== 0 &&
        m.slot.file === last[m.slot.block],
    ),
  ];
}
