import type {
  IAutoMovieMotionHumanAttribute,
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanEnsemblePreset,
  IAutoMovieMotionHumanEnsembleRolePick,
  IAutoMovieMotionHumanFormation,
  IAutoMovieErrorFeasible,
  IAutoMovieMotionError,
  IAutoMovieProficiency,
  IAutoMovieResult,
} from "@automovie/interface";

import { LEVELS as HUMAN_SKILL_LEVELS } from "../../striking-timing/human-skill/LEVELS";
import { HUMAN_ATTRIBUTE_EFFECTS } from "../HUMAN_ATTRIBUTE_EFFECTS";
import { HUMAN_ENSEMBLE_PRESETS } from "../HUMAN_ENSEMBLE_PRESETS";
import { NAMES as HUMAN_ATTRIBUTE_NAMES } from "../human-attribute/NAMES";
import { draw as humanAttributeDraw } from "../human-attribute/draw";
import { stream as humanAttributeStream } from "../human-attribute/stream";
import type { IPrepared as IHumanFormationPrepared } from "../human-formation/IPrepared";
import { count as humanFormationCount } from "../human-formation/count";
import { create as humanFormationCreate } from "../human-formation/create";
import { local as humanFormationLocal } from "../human-formation/local";
import { rear as humanFormationRear } from "../human-formation/rear";
import type { Placement } from "./Placement";
import { flank } from "./flank";
import { normalizePick } from "./normalizePick";
import { normalizePlaces } from "./normalizePlaces";
import { placeOf } from "./placeOf";
import { readHumanValidation } from "../../human-refusal-diagnostics/readHumanValidation";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";

/*
 * How an ensemble's members are resolved from its input (`HumanEnsemble`):
 * each member's attributes and proficiency drawn from the group's distributions
 * by its own keys, its body drawn from the pool, its place its formation slot
 * at second 0 or the place given, then the roles filled in the order given from
 * the members each pick names, and each member's detail read once its role is
 * known.
 */

/**
 * Resolve an ensemble's members, as `HumanEnsemble` documents.
 *
 * @param input The ensemble.
 * @param read Reads a guide's placed root, when the formation follows a
 * guide.
 * @returns The ensemble, or a finding when the count, the pool, a distribution, a role or
 * a place cannot be met, naming the ensemble and the axis.
 */
export function resolve(
  input: IAutoMovieMotionHumanEnsemble.IInput,
  read?: IAutoMovieMotionHumanFormation.Reader,
): IAutoMovieResult<IAutoMovieMotionHumanEnsemble.IEnsemble, IAutoMovieMotionError, null> {
  function refuse(
    axis: string,
    value: unknown,
    reason: string,
    fix: string,
    feasible?: IAutoMovieErrorFeasible,
  ): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${input.id}.${axis}`,
      value,
      ...(feasible === undefined ? {} : { feasible }),
      reason,
      fix,
    });
  }
  if (input.count <= 0)
    return refuse(
      "count",
      input.count,
      "an ensemble has a positive whole number of members",
      "give a positive count",
    );
  if (input.bodies.length === 0)
    return refuse(
      "bodies",
      0,
      "an ensemble's body pool is empty",
      "give at least one body",
    );
  if (input.formation !== undefined && input.places !== undefined)
    return refuse(
      "places",
      input.places,
      "an ensemble uses a formation or places",
      "give only one source of member placement",
    );
  const admitted: ReturnType<typeof humanFormationCreate> | undefined =
    input.formation === undefined
      ? undefined
      : humanFormationCreate(input.formation);
  if (admitted?.success === false) return { ...admitted, value: null };
  const prepared: IHumanFormationPrepared | undefined = admitted?.value;
  const formation: IAutoMovieMotionHumanFormation | undefined = prepared?.formation;
  if (formation !== undefined) {
    const slots: number = humanFormationCount(formation);
    if (slots < input.count)
      return refuse(
        "formation",
        slots,
        `the formation holds ${slots} slots for ${input.count} members`,
        "give the formation a slot for every member",
        { kind: "range", minimum: input.count, maximum: null, unit: "" },
      );
    const frame: IAutoMovieMotionHumanFormation.IFrame = formation.frame;
    if (frame.kind === "guide" && read === undefined)
      return refuseHumanMotion({
        kind: "participant",
        axis: "frame",
        value: frame.subject,
        reason: `the formation follows ${frame.subject}, whose placed path is read only while the performance places its members`,
        fix: "read the slot from a law's context, or give the formation a fixed or path frame",
      });
  }
  let placement: Placement;
  if (prepared === undefined) {
    const places: ReturnType<typeof normalizePlaces> = normalizePlaces(input, refuse);
    if (!places.success) return places;
    placement = places.value;
  } else placement = { type: "formation", prepared };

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
      preset?.proficiency ?? { mean: HUMAN_SKILL_LEVELS.trained, spread: 0 };

  const draws: [IAutoMovieMotionHumanAttribute.Name, (index: number) => number][] = [];
  for (const name of HUMAN_ATTRIBUTE_NAMES) {
    const distribution: IAutoMovieMotionHumanAttribute.IDistribution | undefined = distributions[name];
    if (distribution === undefined) continue;
    const draw: ReturnType<typeof humanAttributeDraw> = humanAttributeDraw(input.seed, input.id, name, distribution);
    if (!draw.success) return draw;
    draws.push([name, draw.value]);
  }
  const proficiencyDraw: ReturnType<typeof humanAttributeDraw> = humanAttributeDraw(input.seed, input.id, "proficiency", proficiency);
  if (!proficiencyDraw.success) return proficiencyDraw;

  // Each member's own draws, keyed by its index.
  const drawn: IAutoMovieMotionHumanEnsemble.IMember[] = [];
  for (let index: number = 0; index < input.count; ++index) {
    const subject: string = `${input.id}.${index}`;
    const attributes: Partial<
      Record<IAutoMovieMotionHumanAttribute.Name, number>
    > = {};
    for (const [name, draw] of draws) attributes[name] = draw(index);
    const p: number = proficiencyDraw.value(index);
    const axes: Partial<Record<IAutoMovieProficiency.Axis, number>> = {};
    if (attributes.discipline !== undefined)
      for (const axis of HUMAN_ATTRIBUTE_EFFECTS.discipline.axes)
        axes[axis] = attributes.discipline;
    const pool: number = Math.min(
      input.bodies.length - 1,
      Math.floor(
        humanAttributeStream(input.seed, input.id, index, "body").float(0) *
          input.bodies.length,
      ),
    );
    const slot: IAutoMovieMotionHumanFormation.ILocal | null =
      formation === undefined ? null : humanFormationLocal(formation, index);
    let place: IAutoMovieMotionHumanEnsemble.IPlace;
    if (placement.type === "formation") {
      const readSlot: ReturnType<IHumanFormationPrepared["slot"]> = placement.prepared.slot(index);
      const slot: IAutoMovieResult<IAutoMovieMotionHumanFormation.ISlot, IAutoMovieMotionError, null> =
        readHumanValidation(undefined, (): IAutoMovieMotionHumanFormation.ISlot => readSlot(0, read));
      if (!slot.success) return slot;
      place = placeOf(slot.value);
    } else if (placement.type === "rule") place = placement.read(index);
    else {
      const listed: IAutoMovieMotionHumanEnsemble.IPlace | undefined = placement.values[index];
      if (listed === undefined)
        return refuse(
          "places",
          placement.values.length,
          `${placement.values.length} places for ${input.count} members`,
          "give a place for every member",
        );
      place = listed;
    }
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
    let candidates: IAutoMovieMotionHumanEnsemble.IMember[];
    if (pick?.type === "indices") {
      candidates = [];
      const seen: Set<number> = new Set();
      for (const i of pick.indices) {
        const candidate: IAutoMovieMotionHumanEnsemble.IMember | undefined = drawn[i];
        if (candidate === undefined || roled[i] !== null || seen.has(i))
          return refuse(
            `roles.${role}.pick`,
            i,
            `member ${i} does not exist, already has a role or is picked twice`,
            "pick distinct free members by index",
          );
        candidates.push(candidate);
        seen.add(i);
      }
    } else candidates = pick?.rank === "front"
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
                        : humanFormationRear(formation, m.slot.block)),
                )
                .reverse()
            : pick?.rank === "flank"
              ? flank(free, formation)
              : free;
    if (spec.count < 0 || spec.count > candidates.length)
      return refuse(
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
  return {
    success: true,
    value: { input, members },
    ...(admitted?.warnings === undefined ? {} : { warnings: admitted.warnings }),
  };
}
