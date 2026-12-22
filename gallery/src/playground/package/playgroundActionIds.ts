import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";

/**
 * The id under which each performer's authored action plays: its anchor, or
 * `action-N` counting the unanchored actions of the whole composition. A
 * performer's actions are listed in binding order, each before its overlays.
 */
export function playgroundActionIds(
  performers: readonly IPlaygroundComposition.IPerformer[],
): ReadonlyMap<string, ReadonlyArray<{ id: string; action: IPlaygroundComposition.IAction }>> {
  let unanchored = 0;
  function list(
    actions: readonly IPlaygroundComposition.IAction[],
  ): Array<{ id: string; action: IPlaygroundComposition.IAction }> {
    return actions.flatMap((action) => [
      { id: action.anchor ?? `action-${++unanchored}`, action },
      ...list(action.over ?? []),
    ]);
  }
  return new Map(performers.map(({ subject, actions }) => [subject, list(actions)]));
}
