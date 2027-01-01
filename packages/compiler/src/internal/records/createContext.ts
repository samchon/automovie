import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest,
  IAutoMovieDeclaration,
} from "@automovie/interface";

import { boundTrial } from "../job/boundTrial";
import type { IFrame } from "./IFrame";
import type { IRequest } from "./IRequest";
import type { IWorkspaceContext } from "./IWorkspaceContext";
import { RESERVE_COPY } from "./RESERVE_COPY";
import { WORKSPACE } from "./WORKSPACE";
import { digestContent } from "./digestContent";
import { digestIds } from "./digestIds";
import type { ICollection } from "./inputs/ICollection";
import type { IForest } from "./inputs/IForest";
import type { IMember } from "./inputs/IMember";
import { collectionKey } from "./inputs/collectionKey";
import { rootKey } from "./inputs/rootKey";
import { markHandle } from "./markHandle";
import { observeWork } from "./observeWork";
import { projectMember } from "./projectMember";
import { reserveCopy } from "./reserveCopy";
import { sampleWorking } from "./sampleWorking";

/** Give a computation its access to the declarations. It is valid as long as its frame is the running one. */
export function createContext(
  request: IRequest,
  frame: IFrame,
): IAutoMovieCompilerQueryContext {
  const { store }: IRequest = request;
  const { kinds }: IForest = frame.forest;
  function check(): void {
    if (request.context !== context) {
      for (const trace of store.traces) trace.complete = false;
      throw new Error("Expired compiler context");
    }
  }
  function member<Type extends IAutoMovieDeclaration["type"]>(
    type: Type, id: string, scope?: readonly IAutoMovieCompilerOwner[],
  ): IAutoMovieCompilerQueryContext.IMember<Extract<IAutoMovieDeclaration, Record<"type", Type>>> | undefined {
    check();
    store.activeTrial?.debit("dependencies");
    const collection: string = collectionKey(type, scope);
    const root: string = rootKey(kinds, scope?.[0] ?? { type, id });
    const node: IMember | undefined = frame.forest.collections.get(collection)?.members.get(
      id,
    );
    if (frame.edges) {
      const key: string = `${frame.inputScope}|m|${collection.length}:${collection}|${id}`;
      if (!frame.inputs.has(key)) {
        frame.inputs.set(key, "presence");
        frame.edges.push({
          type: "input",
          collection,
          id,
          path: [],
          mode: "presence",
          digest: node && "present",
          root,
          inner: frame.inner,
          field: undefined,
        });
      }
    }
    const activeTrace = store.traces[store.traces.length - 1];
    if (activeTrace !== undefined && activeTrace.depth === store.recordDepth) {
      frame.reads.edition?.(`m|${collection.length}:${collection}|${id}`);
      activeTrace.inputs.add(
        `m|${collection.length}:${collection}|${id.length}:${id}|${node === undefined ? "0" : "1"}`,
      );
    }
    // A missing member can be scoped under a retained, refused parent.
    if (frame.admissions?.root(root) ?? (frame.edges && frame.forest.admissions.size &&
        activeTrace && frame.forest.admissions.has(root))) {
      if (activeTrace && activeTrace.depth === store.recordDepth) activeTrace.complete = false;
    }
    return node && projectMember(request, frame, check, { collection, root, node }) as
      IAutoMovieCompilerQueryContext.IMember<Extract<IAutoMovieDeclaration, Record<"type", Type>>>;
  }
  function index<Type extends IAutoMovieDeclaration["type"]>(
    type: Type, scope?: readonly IAutoMovieCompilerOwner[],
  ): readonly IAutoMovieCompilerQueryContext.IMember<Extract<IAutoMovieDeclaration, Record<"type", Type>>>[] {
    check();
    store.activeTrial?.debit("dependencies");
    const collection: string = collectionKey(type, scope);
    const group: ICollection | undefined = frame.forest.collections.get(
      collection,
    );
    const activeTrace = store.traces[store.traces.length - 1];
    const shouldTrace: boolean =
      activeTrace !== undefined && activeTrace.depth === store.recordDepth;
    const parent = scope?.[0] && rootKey(kinds, scope[0]);
    let idsDigest: string | undefined;
    if (frame.edges) {
      const key: string = `${frame.inputScope}|i|${collection.length}:${collection}`;
      if (!frame.inputs.has(key)) {
        idsDigest = digestIds(group, store.activeTrial);
        frame.inputs.set(key, "index");
        frame.edges.push({
          type: "input",
          collection,
          id: undefined,
          path: [],
          mode: "index",
          digest: idsDigest,
          root: parent,
          inner: frame.inner,
          field: undefined,
        });
      }
    }
    if (shouldTrace) {
      frame.reads.edition?.(`i|${collection}`);
      activeTrace!.inputs.add(
        `i|${collection.length}:${collection}|${idsDigest ?? digestIds(group, store.activeTrial)}`,
      );
    }
    const admitted = frame.forest.admissions.size && (frame.admissions || shouldTrace);
    function observeRoot(key: string): void {
      const refused = frame.admissions?.root(key) ?? frame.forest.admissions.has(key);
      if (refused && shouldTrace) activeTrace!.complete = false;
    }
    // A refused parent matters even when its scoped collection is empty.
    if (admitted && parent !== undefined) observeRoot(parent);
    if (!group) return [];
    const trial = store.activeTrial;
    const members = new Array<object>(group.members.size);
    let at = 0;
    for (const node of group.members.values()) {
      trial?.debit("dependencies");
      const root = parent ?? rootKey(kinds, node.scope[0] ?? node);
      if (admitted && parent === undefined) observeRoot(root);
      members[at++] = projectMember(request, frame, check, { collection, root, node });
    }
    return members as IAutoMovieCompilerQueryContext.IMember<Extract<IAutoMovieDeclaration, Record<"type", Type>>>[];
  }
  function observe<T>(name: string, operation: () => T): T {
    check();
    const trial = store.activeTrial;
    if (trial && !trial.debit("operations")) trial.checkpoint?.(`calling ${name}`);
    if (!store.observe) return operation();
    return observeWork(
      store,
      {
        type: "service",
        name,
        entry: frame.entry,
        revision: frame.forest.revision,
      },
      () => {
        trial?.checkpoint?.(`calling ${name}`);
        return operation();
      },
    );
  }
  const context: IWorkspaceContext = {
    member,
    index,
    observe,
    ...(store.keep && {
      keep<Input, Output>(stage: string, run: (input: Input) => Output, input: Input): Output {
        check();
        return store.keep!(stage, run, input);
      },
    }),
    ...(store.trial && {
      [WORKSPACE](answer: object, bytes: number) {
        check();
        const held = store.charges.get(answer);
        if (!held || held.workspace === bytes) return;
        store.trialWorkspace = (store.trialWorkspace ?? 0) + bytes - (held.workspace ?? 0);
        held.workspace = bytes;
        sampleWorking(store);
      },
    }),
    ...(store.activeTrial && {
      [RESERVE_COPY](bytes: number, output?: boolean) {
        check();
        return reserveCopy(store, bytes, output);
      },
      work() {
        check();
        const trial = store.activeTrial;
        return trial?.checkpoint ? boundTrial(trial, "a provider calculation") : trial;
      },
    }),
    digest(value: unknown): string {
      check();
      if (value !== null && typeof value === "object") {
        const kept = store.kept.get(value);
        if (kept !== undefined) return kept.contentDigest;
      }
      return digestContent(value, store.activeTrial);
    },
    size(value: unknown): number {
      check();
      if (value !== null && typeof value === "object") {
        const kept = store.kept.get(value);
        if (kept !== undefined) return kept.encodedSize;
      }
      const { bytes } = AutoMovieGeometryPlainContentOperations.encodePlainContent(value, undefined, undefined, store.activeTrial);
      // The returned view escapes the encoder reservation.
      const drop = store.activeTrial?.hold(bytes.buffer);
      drop?.();
      return bytes.length;
    },
    service<Input, Output>(
      name: string,
      fn: (input: Input) => Output,
      input: Input,
    ): Output {
      return observe(name, () => fn(input));
    },
  };
  if (frame.owner) {
    const owner: IAutoMovieCompilerRequest = frame.owner;
    Object.defineProperty(context, "request", {
      enumerable: true,
      configurable: true,
      get(): IAutoMovieCompilerRequest {
        check();
        if (frame.edges !== null) frame.reads.used = true;
        return owner;
      },
    });
  }
  markHandle(store.handles, context, store.activeTrial);
  return context;
}
