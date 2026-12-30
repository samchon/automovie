import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

import type { IFrame } from "./IFrame";
import type { IInputEdge } from "./IInputEdge";
import type { IRequest } from "./IRequest";
import { digestMember } from "./digestMember";
import type { IField } from "./inputs/IField";
import type { IMember } from "./inputs/IMember";
import type { ISelector } from "./inputs/ISelector";
import { selectChild } from "./inputs/selectChild";

/** Give a declaration to a computation so that every field it reads is written down. */
export function projectMember(
  request: IRequest,
  frame: IFrame,
  check: () => void,
  { collection, root, node }: { readonly collection: string; readonly root: string; readonly node: IMember },
): object {
  const { handles }: IRequest["store"] = request.store;
  function edgeOf(
    path: IInputEdge["path"], mode: IInputEdge["mode"], seen: string | undefined, field: IField | undefined,
  ): IInputEdge {
    return {
      type: "input",
      collection,
      id: node.id,
      path,
      mode,
      digest: seen,
      root,
      inner: frame.inner,
      field,
    };
  }
  /** A value that was read. It is encoded only when an edit or an archive asks what it was. */
  function valueOf(
    path: IInputEdge["path"],
    field: IField | undefined,
    item: unknown,
  ): IInputEdge {
    let digest: string | undefined;
    let origin: { readonly field: IField | undefined; readonly item: unknown } | undefined = {
      field,
      item,
    };
    return {
      type: "input",
      collection,
      id: node.id,
      path,
      mode: "value",
      get digest(): string {
        if (origin !== undefined) {
          digest = path.length === 1 && origin.field !== undefined
            ? origin.field.digest
            : Plain.digestPlainContent(origin.item);
          // An edit may leave this edge with an equal value of a later edition, and then the older one is free.
          origin = undefined;
        }
        return digest!;
      },
      root,
      inner: frame.inner,
      field,
    };
  }
  function project(
    value: unknown,
    path: IInputEdge["path"],
    selector: string | number | ISelector,
  ): object | undefined {
    check();
    const key: PropertyKey | undefined = selectChild(value, selector, request);
    const next: IInputEdge["path"] = [...path, selector];
    const name: string = next[0] as string;
    const field: IField | undefined = node.fields.get(name);
    const inputKey: string | undefined = frame.edges
      ? `${frame.inputScope}|p|${collection.length}:${collection}|${node.id.length}:${node.id}|${pathKey(next)}`
      : undefined;
    let edge: IInputEdge | undefined;
    if (frame.edges && inputKey !== undefined && !frame.inputs.has(inputKey)) {
      edge = edgeOf(
        next,
        "presence",
        key === undefined ? undefined : "present",
        field,
      );
      frame.inputs.set(inputKey, "presence");
      frame.edges.push(edge);
    }
    const activeTrace = request.store.traces[request.store.traces.length - 1];
    if (activeTrace !== undefined && activeTrace.depth === request.store.recordDepth) {
      activeTrace.inputs.add(
        `p|${collection.length}:${collection}|${node.id.length}:${node.id}|${pathKey(next)}|${key === undefined ? "0" : "1"}`,
      );
    }
    if (key === undefined) return undefined;
    const item: unknown = (value as Record<PropertyKey, unknown>)[key];
    const projection: object = {
      get value(): unknown {
        check();
        if (frame.edges && inputKey !== undefined && frame.inputs.get(inputKey) !== "value") {
          const read: IInputEdge = valueOf(next, field, item);
          frame.inputs.set(inputKey, "value");
          // A value also proves presence. Reads in between keep their order.
          if (edge !== undefined && frame.edges.at(-1) === edge)
            frame.edges[frame.edges.length - 1] = read;
          else frame.edges.push(read);
          edge = undefined;
        }
        const readTrace = request.store.traces[request.store.traces.length - 1];
        if (readTrace !== undefined && readTrace.depth === request.store.recordDepth) {
          const seenDigest: string =
            next.length === 1 && field !== undefined
              ? field.digest
              : Plain.digestPlainContent(item);
          readTrace.inputs.add(
            `v|${collection.length}:${collection}|${node.id.length}:${node.id}|${pathKey(next)}|${seenDigest}`,
          );
        }
        if (item === null || typeof item !== "object") return item;
        if (!node.immutable?.has(item)) return structuredClone(item);
        // A solver can select individual rows from a field. Borrow the snapshot's
        // existing index instead of walking every field to mark its descendants.
        // Keep direct projections across switches without searching all roots.
        if (!request.projected) {
          request.projected = {
            fields: new WeakSet(),
            current: node.immutable,
            has(value) {
              return this.current.has(value) || this.fields.has(value);
            },
          };
        } else request.projected.current = node.immutable;
        request.projected.fields.add(item);
        return item;
      },
      child: (step: string | number): object | undefined => project(item, next, step),
      named: (id: string): object | undefined => project(item, next, { id }),
    };
    handles.add(projection);
    return projection;
  }
  function child(name: string): object | undefined {
    return project(node.data, [], name);
  }
  const member: object = {
    get id(): string {
      check();
      return node.id;
    },
    field: child,
    child,
    digest(): string {
      check();
      const seen: string = digestMember(node);
      if (frame.edges) {
        const inputKey: string = `${frame.inputScope}|m|${collection.length}:${collection}|${node.id}`;
        if (frame.inputs.get(inputKey) !== "value") {
          frame.inputs.set(inputKey, "value");
          frame.edges.push(edgeOf([], "value", seen, undefined));
        }
      }
      const digestTrace = request.store.traces[request.store.traces.length - 1];
      if (digestTrace !== undefined && digestTrace.depth === request.store.recordDepth) {
        digestTrace.inputs.add(
          `d|${collection.length}:${collection}|${node.id.length}:${node.id}|${seen}`,
        );
      }
      return seen;
    },
  };
  handles.add(member);
  return member;
}

/** Unambiguous length-delimited typed key for an input read path at every depth. */
function pathKey(path: IInputEdge["path"]): string {
  if (path.length === 1) {
    const step = path[0]!;
    if (typeof step === "object") return `#${step.id.length}:${step.id}`;
    if (typeof step === "number") return `n:${step}`;
    return `s:${step.length}:${step}`;
  }
  let out: string = "";
  for (let i: number = 0; i < path.length; ++i) {
    const step = path[i]!;
    if (i > 0) out += "/";
    if (typeof step === "object") out += `#${step.id.length}:${step.id}`;
    else if (typeof step === "number") out += `n:${step}`;
    else out += `s:${step.length}:${step}`;
  }
  return out;
}
