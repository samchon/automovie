import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeBandUnit } from "../../core/AutoMovieArchetypeBandUnit";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { QuadrupedAnimal } from "./QuadrupedAnimal";
import type { IQuadrupedLeadPlan } from "./IQuadrupedLeadPlan";
import { emitQuadrupedLeadPlan } from "./emitQuadrupedLeadPlan";
import { prepareQuadrupedLeadPlan } from "./prepareQuadrupedLeadPlan";

import type { ICreateCohortQuadrupedProps } from "./ICreateCohortQuadrupedProps";
import type { CreateCohortQuadrupedAffordance } from "./CreateCohortQuadrupedAffordance";
import type { ICreateCohortQuadrupedReference } from "./ICreateCohortQuadrupedReference";
import type { CreateCohortQuadrupedAddition } from "./CreateCohortQuadrupedAddition";

/**
 * Select and build one whole non-equid reference without an equine mass law.
 * Parameter props: Closed whole-reference data, authored selection palette, body
 * constructor and additions.
 * Returns: The independent model with authored mass or its selected bare
 * reference mass.
 * For invalid reference dimensions, mass,
 * tempo or authored lead lengths.
 */
export function createCohortQuadruped<Cohort extends string>(
  props: ICreateCohortQuadrupedProps<Cohort>,
): AutoMovieArchetype<
  CreateCohortQuadrupedAffordance,
  AutoMovieArchetypeQuadrupedBody.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeQuadrupedBody.Dimension> =
    new AutoMovieArchetypeDrawSession(
      props.kind,
      { withersHeight: "m", girth: "m", mass: "kg", tempo: "" },
      props.seed,
      props.params,
    );

  // An omitted cohort has one authored choice domain, independent of seed.
  const supplied: Cohort | undefined = props.cohort;
  const fixed: Cohort | undefined =
    supplied ?? (props.seed === undefined ? props.reference : undefined);
  const candidates: readonly Cohort[] =
    supplied === undefined
      ? [...new Set([props.reference, ...props.choices])]
      : [supplied];

  // Admit profiles and additions before the single whole-reference draw.
  const figures: Partial<
    Record<
      Cohort,
      Readonly<
        Partial<Record<AutoMovieArchetypeQuadrupedBody.Dimension, number>>
      >
    >
  > = {};
  const prepared: Map<Cohort, PreparedReference> = new Map();
  for (const key of candidates) {
    const reference: ICreateCohortQuadrupedReference | undefined =
      props.references[key];
    if (reference === undefined)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: props.kind,
        axis: "cohort",
        value: key,
        feasible: { kind: "alternatives", values: props.names },
        reason: "the catalogue key has no complete reference record",
        fix: "supply the reference's complete source vector before selecting it",
      });
    for (const [axis, value] of [
      ["withersHeight", reference.withers],
      ["girth", reference.girth],
    ] as const)
      positive(axis, value, "m");
    const mass: number | undefined =
      props.params.mass === undefined ? reference.mass : props.params.mass;
    positive("mass", mass, "kg");
    figures[key] = {
      withersHeight: reference.withers,
      girth: reference.girth,
      ...(props.params.mass === undefined && reference.mass !== undefined
        ? { mass: reference.mass }
        : {}),
    };
    const body: AutoMovieArchetypeQuadrupedBody.IBody = props.body(key);
    const rig: AutoMovieArchetypeQuadrupedBody.IRig =
      AutoMovieArchetypeQuadrupedBody.rig(body, {
        withersHeight: reference.withers,
        girth: reference.girth,
      });
    try {
      const lead: IQuadrupedLeadPlan | undefined =
        props.params.lead === undefined
          ? undefined
          : prepareQuadrupedLeadPlan(rig, props.params.lead, props.kind);
      prepared.set(key, { body, lead, addition: props.prepare?.(rig, key) });
    } catch (error) {
      if (
        supplied === undefined &&
        candidates.length > 1 &&
        error instanceof AutoMovieArchetypeRefusal
      )
        throw new AutoMovieArchetypeRefusal({
          kind: error.kind,
          archetype: error.archetype,
          axis: error.axis,
          value: error.value,
          feasible: null,
          reason: `${error.reason}; equipment without a fixed reference must fit the complete catalogue, including ${key}`,
          fix: `${error.fix}; or select an explicit cohort and size equipment for it`,
        });
      throw error;
    }
  }

  const models: Partial<
    Record<
      Cohort,
      Readonly<
        Partial<Record<AutoMovieArchetypeQuadrupedBody.Dimension, number>>
      >
    >
  > = {};
  for (const key of fixed === undefined ? props.choices : [fixed]) {
    const row:
      | Readonly<
          Partial<Record<AutoMovieArchetypeQuadrupedBody.Dimension, number>>
        >
      | undefined = figures[key];
    if (row === undefined)
      throw new RangeError(`The reference ${key} was not prepared`);
    models[key] = row;
  }
  const selected: Cohort | undefined = draw.model("cohort", fixed, models).name;
  if (selected === undefined)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: props.kind,
      axis: "cohort",
      value: null,
      feasible: { kind: "alternatives", values: props.names },
      reason: "a whole-reference catalogue must have an eligible choice",
      fix: "supply a supported reference or a nonempty authored catalogue palette",
    });
  const actual: PreparedReference | undefined = prepared.get(selected);
  if (actual === undefined)
    throw new RangeError(`The selected reference ${selected} was not prepared`);

  draw.dimensions({ tempo: TEMPO });
  if (props.params.mass !== undefined) draw.derive("mass", props.params.mass);
  return QuadrupedAnimal<CreateCohortQuadrupedAffordance>({
    kind: props.kind,
    id: props.params.id,
    name: props.name(selected),
    draw,
    body: actual.body,
    add: (
      builder: AutoMovieArchetypeBuilder<
        CreateCohortQuadrupedAffordance,
        AutoMovieArchetypeQuadrupedBody.Dimension
      >,
    ): void => {
      actual.addition?.(builder);
      if (actual.lead !== undefined)
        emitQuadrupedLeadPlan(actual.lead, builder, "lead");
    },
  });

  /**
   * Keep both source figures and complete authored mass inside their physical
   * numeric domain.
   */
  function positive(
    axis: string,
    value: number | undefined,
    unit: AutoMovieArchetypeBandUnit,
  ): void {
    if (value === undefined || value <= 0)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: props.kind,
        axis,
        value,
        feasible: { kind: "range", minimum: 0, maximum: null, unit },
        reason:
          "the selected reference dimension or complete model mass must be positive",
        fix: "supply a positive physical value; an unknown source mass requires authored complete kilograms",
      });
  }
}

/**
 * Coordinate of the table's declared spread; no unreported animal SD is
 * inferred.
 */
const TEMPO: IAutoMovieArchetypeBand = AutoMovieArchetypeBand.of(
  "",
  -1,
  1,
  "authored coordinate of the species table's declared timing spread; deterministic point rows have zero authored spread without claiming a measured standard deviation",
);

/**
 * One admitted profile and its fixed-size physical addition plans.
 */
interface PreparedReference {
  /**
   * The same profile is reused by selected model construction.
   */
  body: AutoMovieArchetypeQuadrupedBody.IBody;
  /**
   * Non-emitting collar/lead plan, absent when none was requested.
   */
  lead: IQuadrupedLeadPlan | undefined;
  /**
   * Non-emitting species/equipment preparation, absent when no extra parts
   * exist.
   */
  addition: CreateCohortQuadrupedAddition | undefined;
}
