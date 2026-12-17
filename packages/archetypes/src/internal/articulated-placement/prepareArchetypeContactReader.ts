import type {
  IAutoMovieAffordance,
  IAutoMovieArticulationSite,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieArchetypeArticulation } from "../../core/AutoMovieArchetypeArticulation";
import { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";

/** Prepare the contact shape reader for the given model geometry. */
export function prepareArchetypeContactReader(
  spans: readonly AutoMovieArchetypeSpan.ISpan[],
  affordances: readonly IAutoMovieAffordance[],
  travels: ReadonlyMap<string, number>,
  project: AutoMovieArchetypeArticulation.Project,
  retained: readonly IAutoMovieAffordance[] = affordances,
): IAutoMovieArticulationSite<Readonly<Partial<Record<string, number>>>> | undefined {
  type State = Readonly<Partial<Record<string, number>>>;
  type Select = NonNullable<IAutoMovieArticulationSite<State>["select"]>;
  type Result = ReturnType<ReturnType<Select>>;
  interface IGuard {
    anchors: Map<string, IAutoMovieTransform>;
    held: Set<string>;
  }
  const spanGuard: IGuard | undefined =
    spans.length === 0
      ? undefined
      : {
          anchors: new Map<string, IAutoMovieTransform>(),
          held: new Set<string>(),
        };
  if (spanGuard !== undefined) {
    // Read the admitted pose from independent inputs; followers are resolved
    // again by the same travel rules.
    const inputs: Map<string, number> = new Map();
    for (const contact of affordances) {
      const travel: number = travels.get(contact.id) ?? 0;
      if (contact.follows === undefined && travel !== 0)
        inputs.set(contact.id, travel);
    }
    const admitted: AutoMovieArchetypeArticulation.IProjection =
      readArchetypeOperation(project(inputs));
    for (const span of spans)
      for (const end of [span.from, span.to]) {
        if (end.type === "part") return undefined;
        if (end.overhang !== undefined) spanGuard.held.add(end.affordance);
        if (!spanGuard.anchors.has(end.affordance))
          spanGuard.anchors.set(
            end.affordance,
            admitted.frame(end.affordance)!,
          );
      }
  }
  // Complete poses retain declaration order, including when a span is held.
  interface IContact {
    rest: IAutoMovieAffordance;
    current: IAutoMovieAffordance;
  }
  const contacts: Map<string, IContact> = new Map();
  for (const [index, rest] of affordances.entries())
    contacts.set(rest.id, { rest, current: retained[index]! });
  function resolve(
    id: string,
    contact: IContact | undefined,
    state: State,
  ): Result {
    const projected: ReturnType<typeof project> =
      project(AutoMovieArchetypeArticulation.travels(state));
    // The full pose refuses a bad travel before evaluating any span and
    // retains the calling model, which may itself already be articulated.
    if (!projected.success)
      return { ...projected, value: contact?.current ?? null };
    const pose: AutoMovieArchetypeArticulation.IProjection = projected.value;
    if (spanGuard !== undefined)
      for (const [anchor, admitted] of spanGuard.anchors)
        if (!sameCarrierFrame(admitted, pose.frame(anchor)!)) return undefined;
    return {
      success: true,
      value: contact === undefined
        ? null
        : { ...contact.rest, frame: pose.frame(id)! },
    };
  }
  function read(id: string, state: State): IAutoMovieAffordance | undefined {
    const contact: IContact | undefined = contacts.get(id);
    if (contact === undefined || spanGuard?.held.has(id)) return undefined;
    const result: Result = resolve(id, contact, state);
    return result?.success ? (result.value ?? undefined) : undefined;
  }
  function select(id: string): ReturnType<Select> {
    if (spanGuard?.held.has(id)) return (): undefined => undefined;
    const contact: IContact | undefined = contacts.get(id);
    return (state: State): Result => resolve(id, contact, state);
  }
  return Object.assign(read, { select });
}

/** Compare the anchor origin and the rigid frame a held span reads. */
function sameCarrierFrame(
  left: IAutoMovieTransform,
  right: IAutoMovieTransform,
): boolean {
  return (
    Object.is(left.translation.x, right.translation.x) &&
    Object.is(left.translation.y, right.translation.y) &&
    Object.is(left.translation.z, right.translation.z) &&
    Object.is(left.rotation.x, right.rotation.x) &&
    Object.is(left.rotation.y, right.rotation.y) &&
    Object.is(left.rotation.z, right.rotation.z) &&
    Object.is(left.rotation.w, right.rotation.w) &&
    Object.is(left.scale.x, right.scale.x) &&
    Object.is(left.scale.y, right.scale.y) &&
    Object.is(left.scale.z, right.scale.z)
  );
}
