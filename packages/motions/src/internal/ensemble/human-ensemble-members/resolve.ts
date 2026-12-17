import type {
  IAutoMovieErrorFeasible,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanAttribute,
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanEnsemblePreset,
  IAutoMovieMotionHumanEnsembleRolePick,
  IAutoMovieMotionHumanFormation,
  IAutoMovieProficiency,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { LEVELS as HUMAN_SKILL_LEVELS } from "../../striking-timing/human-skill/LEVELS";
import { HUMAN_ATTRIBUTE_EFFECTS } from "../HUMAN_ATTRIBUTE_EFFECTS";
import { HUMAN_ENSEMBLE_PRESETS } from "../HUMAN_ENSEMBLE_PRESETS";
import { NAMES as HUMAN_ATTRIBUTE_NAMES } from "../human-attribute/NAMES";
import { draw as humanAttributeDraw } from "../human-attribute/draw";
import { stream as humanAttributeStream } from "../human-attribute/stream";
import { local as humanFormationLocal } from "../human-formation/local";
import { rear as humanFormationRear } from "../human-formation/rear";
import { flank } from "./flank";
import { normalizePick } from "./normalizePick";

/**
 * Cast a group: each member's body, proficiency and attributes by keyed draws,
 * their place or slot, then the roles in the order given.
 */
export function resolve(
  input: IAutoMovieMotionHumanEnsemble.IInput,
): IAutoMovieResult<IAutoMovieMotionHumanEnsemble.IEnsemble, IAutoMovieMotionError, null> {
  const warnings: IAutoMovieMotionError[] = [];
  function refuse(
    axis: string,
    value: unknown,
    reason: string,
    fix: string,
    feasible?: IAutoMovieErrorFeasible,
  ): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
    return withContactWarnings(
      refuseHumanMotion({
        kind: "parameter",
        axis: `${input.id}.${axis}`,
        value,
        ...(feasible === undefined ? {} : { feasible }),
        reason,
        fix,
      }),
      { warnings },
    );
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
  const formation: IAutoMovieMotionHumanFormation | undefined = input.formation;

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
    const draw: ReturnType<typeof humanAttributeDraw> = humanAttributeDraw(
      input.seed,
      input.id,
      name,
      distribution,
    );
    if (!draw.success) return withContactWarnings(draw, { warnings });
    if (draw.warnings !== undefined) warnings.push(...draw.warnings);
    draws.push([name, draw.value]);
  }
  const proficiencyDraw: ReturnType<typeof humanAttributeDraw> = humanAttributeDraw(
    input.seed,
    input.id,
    "proficiency",
    proficiency,
  );
  if (!proficiencyDraw.success)
    return withContactWarnings(proficiencyDraw, { warnings });
  if (proficiencyDraw.warnings !== undefined)
    warnings.push(...proficiencyDraw.warnings);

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
    let slot: IAutoMovieMotionHumanFormation.ILocal | null = null;
    let place: IAutoMovieMotionHumanEnsemble.IMember["place"];
    if (formation !== undefined) {
      const local: ReturnType<typeof humanFormationLocal> =
        humanFormationLocal(formation, index);
      if (!local.success) return withContactWarnings(local, { warnings });
      slot = local.value;
      place = { formation, slot: index };
    } else {
      const listed: IAutoMovieMotionHumanEnsemble.IPlace | undefined =
        input.places?.[index];
      if (listed === undefined)
        return refuse(
          "places",
          input.places?.length ?? 0,
          `${input.places?.length ?? 0} places for ${input.count} members`,
          "give a formation, or a place for every member",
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
    (
      m: IAutoMovieMotionHumanEnsemble.IMember,
    ): IAutoMovieMotionHumanEnsemble.IMember => {
      const role: string | null = roled[m.index]!;
      return {
        ...m,
        role,
        detail:
          input.detail?.find(
            (row: IAutoMovieMotionHumanEnsemble.IDetail): boolean =>
              (row.role === undefined || row.role === role) &&
              (row.block === undefined || row.block === m.slot?.block) &&
              (row.rank === undefined || row.rank === m.slot?.rank),
          )?.detail ?? m.detail,
      };
    },
  );
  return {
    success: true,
    value: { input, members },
    ...(warnings.length === 0 ? {} : { warnings }),
  };
}
