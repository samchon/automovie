import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";
import type { IAutoMovieCompilerLocation } from "@automovie/interface";

import { finding } from "../diagnostics/finding";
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
  function project(
    value: unknown,
    path: IInputEdge["path"],
    selector: string | number | ISelector,
  ): object | undefined {
    check();
    const key: PropertyKey | undefined = selectChild(value, selector, request);
    const next: IInputEdge["path"] = [...path, selector];
    const name: string = next[0] as string;
    if (key === -1)
      return refuseDuplicate(value as readonly ISelector[], name, selector as ISelector);
    const field: IField | undefined = node.fields.get(name);
    let edge: IInputEdge | undefined = edgeOf(
      next,
      "presence",
      key === undefined ? undefined : "present",
      field,
    );
    frame.edges?.push(edge);
    if (key === undefined) return undefined;
    const item: unknown = (value as Record<PropertyKey, unknown>)[key];
    const projection: object = {
      get value(): unknown {
        check();
        if (edge && frame.edges) {
          const read: IInputEdge = edgeOf(next, "value", next.length === 1 ? field!.digest : Plain.digestPlainContent(item), field);
          // A value also proves presence. Reads in between keep their order.
          if (frame.edges.at(-1) === edge)
            frame.edges[frame.edges.length - 1] = read;
          else frame.edges.push(read);
          edge = undefined;
        }
        return item === null || typeof item !== "object" ? item : structuredClone(item);
      },
      child: (step: string | number): object | undefined => project(item, next, step),
      named: (id: string): object | undefined => project(item, next, { id }),
    };
    handles.add(projection);
    return projection;
  }
  function refuseDuplicate(
    rows: readonly ISelector[],
    field: string,
    { id }: ISelector,
  ): never {
    const sources: IAutoMovieCompilerLocation[] = [];
    for (const row of rows)
      if (row?.id === id)
        for (const one of frame.forest.roots.values()) {
          const source: IAutoMovieCompilerLocation | undefined = one.locations.get(
            row,
          );
          if (source) sources.push(source);
        }
    request.refusal = finding("duplicate", [node.id, field, id], sources.length ? sources : node.sources, id,
      "One named member", "Several members have this id.", "Give each member a distinct id.");
    throw request.refusal;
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
      frame.edges?.push(edgeOf([], "value", seen, undefined));
      return seen;
    },
  };
  handles.add(member);
  return member;
}
