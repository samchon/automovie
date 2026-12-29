import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentPiece,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { declareFurnishing } from "./declareFurnishing";

type IFilled<Value> = Value extends Record<"measure", unknown>
  ? number
  : Value extends object
    ? { [Key in keyof Value]: IFilled<Value[Key]> }
    : Value;

/**
 * A room by its plan: each piece with the model of its slot, and each named measure
 * with the number that the author states or the plan proposes.
 *
 * A piece of an optional slot stands only where the author fills that slot. A measure
 * that nobody states is left out.
 *
 * @param location Where the author's call stands, for the plan's own models.
 * @param plan The list of pieces and rows.
 * @param choices The room, the models, the measures and the pieces left out.
 * @param seed Seeds the plan's own models.
 */
export function furnishPlan<Slot extends string, Measure extends string>(
  location: IAutoMovieCompilerLocation | undefined,
  plan: AutoMovieArchetypeEnvironmentFurnishing.IRoomPlan<Slot, Measure>,
  choices: AutoMovieArchetypeEnvironmentFurnishing.IRoomChoices<Slot, Measure>,
  seed?: number,
): IAutoMovieEnvironmentFurnishing {
  const measured = (name: Measure): number | undefined => {
    const proposed = plan.measures?.[name];
    return (
      choices.measures[name] ??
      (typeof proposed === "object" ? choices.measures[proposed.measure] : proposed)
    );
  };
  /** The same data with every named measure replaced by its number. */
  function filled<Value>(value: Value): IFilled<Value>;
  function filled(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(filled);
    if (typeof value !== "object" || value === null) return value;
    if ("measure" in value) return measured(value.measure as Measure);
    return Object.fromEntries(
      Object.entries(value)
        .map(([key, field]) => [key, filled(field)] as const)
        .filter(([, field]) => field !== undefined),
    );
  }
  const models: Map<Slot, IAutoMovieEnvironmentModelSource> = new Map();
  for (const slot of Object.keys(plan.models) as Slot[]) {
    const { create, sizes, optional } = plan.models[slot];
    const piece = choices.models[slot];
    if (piece === undefined && optional) continue;
    models.set(
      slot,
      piece?.source ??
        create({ ...piece, location, ...filled(sizes ?? {}) }, seed),
    );
  }
  const pieces = (
    list: readonly AutoMovieArchetypeEnvironmentFurnishing.IPlanPiece<Slot, Measure>[],
    scope: string,
  ): IAutoMovieEnvironmentPiece[] =>
    list
      .filter(
        ({ id, model }) =>
          models.has(model) && !choices.without?.includes(`${scope}${id}`),
      )
      .map(({ model, ...piece }) => ({
        ...filled(piece),
        model: models.get(model)!,
      }));
  return declareFurnishing(
    choices,
    pieces(plan.pieces ?? [], ""),
    (plan.rows ?? []).map(({ pieces: group, ...row }) => ({
      ...filled(row),
      pieces: pieces(group, `${row.id}/`),
    })),
  );
}
