import type { IAutoMovieAffordance, IAutoMovieTransform } from "@automovie/interface";
import { AutoMovieArchetypeArticulation } from "../../core/AutoMovieArchetypeArticulation";
import { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";

/** Prepare the contact shape reader for the given model geometry. */
export function prepareArchetypeContactReader(
  spans: readonly AutoMovieArchetypeSpan.ISpan[],
  affordances: readonly IAutoMovieAffordance[],
  travels: ReadonlyMap<string, number>,
  project: ReturnType<typeof AutoMovieArchetypeArticulation.prepare>,
): ((id: string, state: Readonly<Partial<Record<string, number>>>) => IAutoMovieAffordance | undefined) | undefined {
  const spanGuard =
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
      project(inputs);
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
  const contacts: ReadonlyMap<string, IAutoMovieAffordance> = new Map(
    affordances.map(
      (contact: IAutoMovieAffordance): [string, IAutoMovieAffordance] => [
        contact.id,
        contact,
      ],
    ),
  );
  return (
    id: string,
    state: Readonly<Partial<Record<string, number>>>,
  ): IAutoMovieAffordance | undefined => {
    const contact: IAutoMovieAffordance | undefined = contacts.get(id);
    if (contact === undefined || spanGuard?.held.has(id)) return undefined;
    const pose: AutoMovieArchetypeArticulation.IProjection = project(
      AutoMovieArchetypeArticulation.travels(state),
    );
    if (spanGuard !== undefined)
      for (const [anchor, admitted] of spanGuard.anchors)
        if (!sameCarrierFrame(admitted, pose.frame(anchor)!))
          return undefined;
    return { ...contact, frame: pose.frame(id)! };
  };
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
