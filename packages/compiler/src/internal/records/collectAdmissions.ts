import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerFinding,
} from "@automovie/interface";

import type { IAutoMovieCompilerJobRequest } from "../../session";
import type { IRecord } from "./IRecord";
import type { IForest } from "./inputs/IForest";
import type { IRoot } from "./inputs/IRoot";
import { overlayForest } from "./inputs/overlayForest";
import { rootKey } from "./inputs/rootKey";
import type { publicationCopies } from "./publicationCopies";

type Finding = IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>;

/**
 * Capture findings in read order, before a planned last use can release its
 * record and edges. A shared dependency is visited once per overlay scope.
 */
export function collectAdmissions(
  forest: IForest,
  trial?: IAutoMovieCompilerJobRequest.ITrial,
  publication?: ReturnType<typeof publicationCopies>,
): {
  readonly findings: Finding[];
  readonly root: (key: string) => boolean;
  /** True even on a second read of a refusal already reported to an outer request. */
  readonly record: (record: IRecord) => boolean;
} {
  const findings: Finding[] = [];
  const reported = new Set<readonly Finding[]>();
  const seen = new WeakMap<IForest, WeakMap<IRecord, boolean>>();
  const scopes = new WeakMap<IForest, WeakMap<IRoot, IForest>>();
  let indexes: WeakMap<IForest, Map<string, boolean>> | undefined;
  function add(scope: IForest, key: string): boolean {
    if (trial && !trial.debit("dependencies")) trial.checkpoint?.("reading admission findings");
    const own = scope.admissions.get(key);
    if (own?.length && !reported.has(own)) {
      reported.add(own);
      const copy = publication ? publication.clone(own) : structuredClone(own);
      for (const item of copy) findings.push(item);
    }
    return !!own?.length;
  }
  // Different consumers of one ordered index see the same admissions in
  // this exact overlay. A repeated read still makes a nested trace incomplete.
  function index(scope: IForest, collection: string): boolean {
    indexes ??= new WeakMap();
    let known = indexes.get(scope);
    const prior = known?.get(collection);
    if (prior !== undefined) return prior;
    let refused = false;
    const group = scope.collections.get(collection);
    if (group)
      for (const member of group.members.values())
        refused = add(scope, rootKey(scope.kinds, member.scope[0] ?? member)) || refused;
    if (!known) {
      known = new Map();
      indexes.set(scope, known);
    }
    known.set(collection, refused);
    return refused;
  }
  // Reproduce the actual overlay order, including repeated names and new
  // collection members. These views never become live verification stamps.
  function inside(scope: IForest, inner: readonly IRoot[]): IForest {
    for (const root of inner) {
      if (trial && !trial.debit("dependencies")) trial.checkpoint?.("reading admission findings");
      let children = scopes.get(scope);
      if (!children) scopes.set(scope, children = new WeakMap());
      let nested = children.get(root);
      if (!nested) {
        nested = overlayForest(scope, root, scope.stamp, trial);
        children.set(root, nested);
      }
      scope = nested;
    }
    return scope;
  }
  interface IVisit {
    readonly record: IRecord;
    readonly scope: IForest;
    readonly walked: WeakMap<IRecord, boolean>;
    next: number;
    refused: boolean;
  }
  function visit(record: IRecord, scope: IForest): boolean {
    const pending: IVisit[] = [];
    function enter(child: IRecord, at: IForest): boolean {
      if (!at.admissions.size && !child.inlineAdmissions) return false;
      let walked = seen.get(at);
      if (!walked) seen.set(at, walked = new WeakMap());
      const previous = walked.get(child);
      if (previous !== undefined) return previous;
      walked.set(child, false);
      pending.push({ record: child, scope: at, walked, next: 0, refused: false });
      return false;
    }
    const known: boolean = enter(record, scope);
    while (pending.length) {
      const current: IVisit = pending[pending.length - 1]!;
      const edge = current.record.edges[current.next++];
      if (!edge) {
        current.walked.set(current.record, current.refused);
        pending.pop();
        if (!pending.length) return current.refused;
        pending[pending.length - 1]!.refused ||= current.refused;
        continue;
      }
      if (trial && !trial.debit("dependencies")) trial.checkpoint?.("reading admission findings");
      // Visit every edge, even after an earlier refusal, in read order.
      const at = edge.inner.length ? inside(current.scope, edge.inner) : current.scope;
      if (edge.type === "record") current.refused = enter(edge.record, at) || current.refused;
      else if (edge.root !== undefined) current.refused = add(at, edge.root) || current.refused;
      else if (edge.mode === "index" && at.admissions.size)
        current.refused = index(at, edge.collection) || current.refused;
    }
    return known;
  }
  return {
    findings,
    root: (key) => add(forest, key),
    record: (record) => visit(record, forest),
  };
}
