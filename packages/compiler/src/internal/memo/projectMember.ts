import type { IAutoMovieCompilerLocation } from "@automovie/interface";

import { digest } from "../content";
import { finding } from "../diagnostics";
import { type IMember, type IObservation, type IRoot, type ISelector, durability, selectChild } from "../inputs";
import type { IFrame } from "./IFrame";
import type { IRequest } from "./IRequest";
import { record } from "./record";

export function projectMember(
  request: IRequest,
  frame: IFrame,
  check: () => void,
  collection: string,
  node: IMember,
): object {
  function project(value: unknown, path: IObservation["path"], selector: string | number | ISelector): object | undefined {
    check();
    const key: PropertyKey | undefined = selectChild(value, selector, request);
    const next: IObservation["path"] = [...path, selector];
    const field: string = next[0] as string;
    if (key === -1 && typeof selector === "object") {
      const sources: IAutoMovieCompilerLocation[] = [];
      for (const candidate of value as readonly ISelector[])
        if (candidate?.id === selector.id)
          for (const root of request.forest.roots.values() as Iterable<IRoot>) {
            const source: IAutoMovieCompilerLocation | undefined = root.locations.get(candidate);
            if (source) sources.push(source);
          }
      request.refusal = finding("duplicate", [node.id, field, selector.id],
        sources.length ? sources : node.sources, selector.id, "One named member",
        "Several members have this id.", "Give each member a distinct id.");
      throw request.refusal;
    }
    const item: unknown = key === undefined ? undefined : (value as Record<PropertyKey, unknown>)[key];
    let observation: IObservation | undefined = request.stack.size ? {
      type: "input", collection, id: node.id, path: next, mode: "presence",
      digest: key === undefined ? undefined : "present", created: node.created,
      durability: durability(node.type), revision: node.fields.get(field)?.revision ?? node.revised,
    } : undefined;
    if (observation) record(frame, observation);
    if (key === undefined) return;
    function child(name: string | number): object | undefined {
      return project(item, next, name);
    }
    const projection: object = {
      get value(): unknown {
        check();
        if (observation?.mode === "presence") {
          const value: IObservation = { ...observation, mode: "value",
            digest: next.length === 1 ? node.fields.get(field)!.digest : digest(item) };
          // A value also proves presence. Preserve the order of any intervening reads.
          if (frame.reads.at(-1) === observation) frame.reads[frame.reads.length - 1] = value;
          else record(frame, value);
          observation = value;
        }
        return item === null || typeof item !== "object" ? item : structuredClone(item);
      },
      child,
      named(id: string): object | undefined {
        return project(item, next, { id });
      },
    };
    request.store.handles.add(projection);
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
    field: child, child,
    digest(): string {
      check();
      if (request.stack.size) {
        for (const [name, entry] of node.fields)
          record(frame, {
            type: "input", collection, id: node.id, path: [name], mode: "value",
            digest: entry.digest, created: node.created,
            durability: durability(node.type), revision: entry.revision,
          });
      }
      const entries: [string, string][] = [];
      for (const [name, entry] of node.fields) entries.push([name, entry.digest]);
      return digest(entries);
    },
  };
  request.store.handles.add(member);
  return member;
}
