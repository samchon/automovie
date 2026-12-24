import type { IHumanAction } from "../human-action/IHumanAction";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";

/**
 * Project the minimal slice of a performance snapshot observed by one performer.
 *
 * Returning plain data lets the compiler database backdate unchanged performers
 * when an independent sibling performer is edited.
 */
export function projectPerformerInput(
  snapshot: IPerformanceSnapshot,
  performerId: string,
): projectPerformerInput.ISlice | null {
  const row = snapshot.performers.find((item) => item.id === performerId);
  if (!row) return null;
  const { timing } = snapshot;
  const ownActions = timing.actions.filter(
    (item) => item.performer === performerId,
  );
  const relevantHumans: readonly IHumanAction[] = timing.humans
    ? timing.humans.filter(
        (item) => item.row.performer === performerId || referencesPerformer(item.parts, performerId),
      )
    : [];
  const ownTracks = timing.tracks.filter(
    (item) => item.performer === performerId,
  );
  const ownEntities = timing.entities?.filter((item) => item.performer === performerId) ??
    [];
  const ownForces = snapshot.forces.filter(
    (item) => item.subject === performerId,
  );
  const ownGroupContacts = snapshot.groupContacts.filter((item) =>
    item.members.includes(performerId),
  );
  const ownSimulations = snapshot.simulations.filter((item) =>
    item.kind !== "kinematic" && Object.hasOwn(item.subjects, performerId));
  const ownProps = snapshot.props.filter((item) =>
    item.worn?.subject === performerId || item.held?.subject === performerId
    || (item.mate !== undefined && item.mate.type !== "socket" && item.mate.wearer === performerId));
  const ownGazes = snapshot.gazes?.filter((item) =>
    item.subject === performerId
    || item.dwells.some((dwell) => dwell.target.kind === "person" && dwell.target.subject === performerId));
  const keepClearActor = !snapshot.releaseOnly && (timing.humans?.some((
    action,
  ) =>
    action.parts.some((part) => part.type === "keepClear"
      && (action.row.performer === performerId
        || (part.props.obstacle.type === "entity" && part.props.obstacle.entity === performerId)))) ?? false);
  return {
    selection: snapshot.selection,
    ...(snapshot.releaseOnly ? { releaseOnly: true } : {}),
    row,
    environment: row.source.type === "placement"
      ? snapshot.environment
      : undefined,
    domainActor: snapshot.domainActors?.includes(performerId) ?? false,
    keepClearActor,
    ownActions,
    relevantHumans,
    ownTracks,
    ownEntities,
    ownForces,
    ownGroupContacts,
    ownSimulations,
    ownProps,
    ...(ownGazes?.length ? { ownGazes } : {}),
  };
}

export namespace projectPerformerInput {
  export interface ISlice {
    readonly selection: IPerformanceSnapshot["selection"];
    readonly releaseOnly?: boolean;
    readonly row: IPerformanceSnapshot["performers"][number];
    readonly environment: IPerformanceSnapshot["environment"];
    readonly domainActor: boolean;
    readonly keepClearActor: boolean;
    readonly ownActions: IPerformanceSnapshot["timing"]["actions"];
    readonly relevantHumans: readonly IHumanAction[];
    readonly ownTracks: IPerformanceSnapshot["timing"]["tracks"];
    readonly ownEntities: NonNullable<IPerformanceSnapshot["timing"]["entities"]>;
    readonly ownForces: IPerformanceSnapshot["forces"];
    readonly ownGroupContacts: IPerformanceSnapshot["groupContacts"];
    readonly ownSimulations: IPerformanceSnapshot["simulations"];
    readonly ownProps: IPerformanceSnapshot["props"];
    readonly ownGazes?: IPerformanceSnapshot["gazes"];
  }
}

function referencesPerformer(value: unknown, performerId: string): boolean {
  if (typeof value === "string") return value === performerId;
  if (value === null || typeof value !== "object") return false;
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; ++i)
      if (referencesPerformer(value[i], performerId)) return true;
    return false;
  }
  const record = value as Record<string, unknown>;
  for (const key in record)
    if (
      Object.hasOwn(record, key) &&
      referencesPerformer(record[key], performerId)
    )
      return true;
  return false;
}
