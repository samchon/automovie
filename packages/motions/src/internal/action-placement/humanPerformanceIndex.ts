import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

export interface IHumanPerformanceIndex {
  readonly people: Map<string, number>;
  readonly props: Map<string, number>;
  readonly anchors: Map<
    string,
    IAutoMovieMotionHumanPerformanceState.IPlacedSubject
  >;
  readonly actions: Map<IAutoMovieMotionHumanSegment.IPerson, IHumanActionIndex>;
}

export interface IHumanActionIndex {
  readonly occurrences: Map<string, number>;
  readonly segments: Map<number, IAutoMovieMotionHumanSegment>;
  readonly overlays: Map<number, IAutoMovieMotionHumanSegment>;
}

const indexes: WeakMap<object, IHumanPerformanceIndex> = new WeakMap();

/** Bind the owned collections to the constructed state before placement. */
export function bindHumanPerformanceIndex(
  state: IAutoMovieMotionHumanPerformanceState,
): IHumanPerformanceIndex {
  const index: IHumanPerformanceIndex = {
    people: new Map(),
    props: new Map(),
    anchors: new Map(),
    actions: new Map(),
  };
  indexes.set(state, index);
  return index;
}

/** Copies and views resolve from the collections they supply. */
export function getHumanPerformanceIndex(
  state: object,
): IHumanPerformanceIndex | undefined {
  return indexes.get(state);
}

/** Index an admitted action according to placement order and role. */
export function indexPlacedHumanAction(
  state: IAutoMovieMotionHumanPerformanceState,
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  riding: boolean,
  anchor: IAutoMovieMotionHumanPerformanceState.IPlacedSubject | undefined,
): void {
  const index: IHumanPerformanceIndex | undefined =
    getHumanPerformanceIndex(state);
  if (index === undefined) return;
  let actions: IHumanActionIndex | undefined = index.actions.get(person);
  if (actions === undefined) {
    actions = {
      occurrences: new Map(),
      segments: new Map(),
      overlays: new Map(),
    };
    index.actions.set(person, actions);
  }
  actions.occurrences.set(
    segment.id,
    (actions.occurrences.get(segment.id) ?? 0) + 1,
  );
  const placed: IHumanActionIndex["segments"] = riding
    ? actions.overlays
    : actions.segments;
  if (!placed.has(segment.entry)) placed.set(segment.entry, segment);
  if (anchor !== undefined) index.anchors.set(anchor.id, anchor);
}

/** Count primary and riding occurrences visible to one state. */
export function countPlacedHumanActionOccurrences(
  state: IAutoMovieMotionHumanPerformanceState,
  person: IAutoMovieMotionHumanSegment.IPerson,
  id: string,
): number {
  const index: IHumanPerformanceIndex | undefined =
    getHumanPerformanceIndex(state);
  if (index !== undefined)
    return index.actions.get(person)?.occurrences.get(id) ?? 0;
  let count: number = 0;
  for (const segment of person.segments) if (segment.id === id) ++count;
  for (const overlay of person.overlays) if (overlay.id === id) ++count;
  return count;
}
