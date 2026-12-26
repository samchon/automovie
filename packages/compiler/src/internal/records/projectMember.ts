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
          let read: IInputEdge;
          if (next.length === 1 && field !== undefined) {
            let origin: IField | undefined = field;
            let cachedDigest: string | undefined;
            read = {
              type: "input",
              collection,
              id: node.id,
              path: next,
              mode: "value",
              get digest(): string {
                if (cachedDigest === undefined) {
                  cachedDigest = origin!.digest;
                  origin = undefined;
                }
                return cachedDigest;
              },
              root,
              inner: frame.inner,
              field,
            };
          } else {
            read = edgeOf(next, "value", Plain.digestPlainContent(item), field);
          }
          // A value also proves presence. Reads in between keep their order.
          if (frame.edges.at(-1) === edge)
            frame.edges[frame.edges.length - 1] = read;
          else frame.edges.push(read);
          edge = undefined;
        }
        return item === null || typeof item !== "object" || node.immutable?.has(item)
          ? item
          : structuredClone(item);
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
      frame.edges?.push(edgeOf([], "value", seen, undefined));
      return seen;
    },
  };
  handles.add(member);
  return member;
}
