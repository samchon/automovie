import type { IArchetypeCallFacts } from "./IArchetypeCallFacts";
import type { ISourceModule } from "./ISourceModule";
import type { ISourceNode } from "./ISourceNode";
import type { ISourcePlace } from "./ISourcePlace";
import type { createSourceTypes } from "./createSourceTypes";
import { findSourceName } from "./findSourceName";
import { groupFor } from "./groupFor";
import type { indexArchetypeReaders } from "./indexArchetypeReaders";
import { readSourceComment } from "./readSourceComment";
import { visitSource } from "./visitSource";

/**
 * Reads what the source of one public call states about it.
 *
 * @param props The export, its function or `null`, and whether its namespace
 *   publishes several functions, so that a reader must name the one it calls.
 */
export function describeArchetypeCall(props: {
  load: (path: string) => ISourceModule | null;
  types: ReturnType<typeof createSourceTypes>;
  readersOf: ReturnType<typeof indexArchetypeReaders>;
  module: string;
  exportName: string;
  aliases?: readonly string[];
  owner: ISourcePlace;
  method: { readonly name: string; readonly place: ISourcePlace } | null;
  grouped: boolean;
}): IArchetypeCallFacts {
  const { load, types, owner, method } = props;
  const place: ISourcePlace = method?.place ?? owner;
  const comment = readSourceComment(place.module.text, place.node.start);
  const inputs: ISourceNode[] = method === null
    ? []
    : (place.node["params"] as ISourceNode[]);
  const annotation = (node: unknown): ISourcePlace | null => {
    const type = (node as ISourceNode | null | undefined)?.["typeAnnotation"];
    return type === null || type === undefined
      ? null
      : { ...place, node: type as ISourceNode };
  };
  // A model may take its source location and id before the options object.
  // Preserve those positional arguments as well as the choices inside it.
  const positional = inputs.map((node) => String(parameterOf(node)?.["name"] ?? "props"));
  const options = positional.findIndex((name) => name !== "location" && name !== "id");
  const firstParam = parameterOf(inputs[options > 0 ? options : 0]);
  const fields: Map<string, ISourcePlace[]> = new Map();
  let hasSeed: boolean = inputs.some(
    (node: ISourceNode): boolean => parameterOf(node)?.["name"] === "seed",
  );
  if (firstParam?.type === "RestElement") {
    const restType: ISourcePlace | null = annotation(
      firstParam["typeAnnotation"],
    );
    if (restType !== null) {
      for (const tuple of tupleMembers(restType)) {
        const elements = (tuple.node["elementTypes"] ?? []) as ISourceNode[];
        for (const element of elements) {
          const inner: ISourceNode =
            element.type === "TSNamedTupleMember"
              ? (element["elementType"] as ISourceNode)
              : element;
          if (
            element.type === "TSNamedTupleMember" &&
            wordOf(element["label"]) === "seed"
          )
            hasSeed = true;
          for (const [key, list] of types.fields({ ...tuple, node: inner })) {
            const group = groupFor(fields, key);
            for (const type of list) group.push(type);
          }
        }
      }
    }
  } else {
    const input: ISourcePlace | null = annotation(
      firstParam?.["typeAnnotation"],
    );
    if (input !== null)
      for (const [key, list] of types.fields(input)) fields.set(key, list);
  }
  const variants: string[] = [...fields]
    .filter(([name]: [string, ISourcePlace[]]): boolean => !SHARED_FIELDS.has(name))
    .flatMap(([name, each]: [string, ISourcePlace[]]): string[] =>
      [...new Set(each.flatMap((type: ISourcePlace): string[] => [...types.literals(type)]))].map(
        (value: string): string => `${name}=${value}`,
      ),
    )
    .sort(order);
  const declared: ISourcePlace | null = annotation(place.node["returnType"]);
  const ids: string[] = declared === null ? [] : modelIds(types, declared);
  const builder: string | null =
    method === null ? null : builderOf(load, place);
  const ownPath: string = `packages/archetypes/src/${props.module}`;
  const queriedPaths: Set<string> = new Set(
    props.readersOf(
      props.exportName,
      props.grouped && method !== null ? method.name : null,
    ),
  );
  for (const alias of props.aliases ?? []) {
    for (const hit of props.readersOf(alias, null)) queriedPaths.add(hit);
  }
  queriedPaths.delete(ownPath);
  const paths: string[] = [...queriedPaths].sort(order);
  const uses: Record<string, string[]> = {};
  for (const path of paths) {
    if (path.startsWith("packages/archetypes/")) continue;
    const parts: string[] = path.split("/");
    const user: string = parts[0] === "packages" ? parts[1]! : parts[0]!;
    (uses[user] ??= []).push(path);
  }
  const units: ISourceNode | undefined = place.block?.get("UNITS");
  return {
    module: props.module,
    exportName: props.exportName,
    method: method?.name ?? null,
    variants: variants.length === 0 ? ["default"] : variants,
    parameters: fields.size === 0
      ? positional.sort(order)
      : [...new Set([...(options > 0 ? positional : []), ...fields.keys()])].sort(order),
    units: units === undefined
      ? []
      : [...leaves(types, { ...place, node: units, bound: new Map() })].sort(order),
    seedLaw: hasSeed ? (comment.seed ?? "Undocumented.") : null,
    affordances: ids,
    detailBehavior: fields.has("detail")
      ? "low-and-high"
      : ids.length > 0
        ? "low-only"
        : "none",
    internalCallPaths: paths
      .filter((path: string): boolean => path.startsWith("packages/archetypes/"))
      .map((path: string): string => path.slice("packages/archetypes/".length)),
    uses,
    sharedBuilder: builder?.replace(/^src\//, "") ?? null,
    expectedBehavior:
      comment.description ||
      readSourceComment(owner.module.text, owner.node.start).description,
  };
}

/** Fields every family has, which choose no form of it. */
const SHARED_FIELDS: ReadonlySet<string> = new Set(["detail", "id", "location"]);

/** Detail wrappers that only dress a model produced elsewhere. */
const DETAIL_WRAPPERS: ReadonlySet<string> = new Set([
  "src/internal/detail-forms/dressModel.ts#dressModel",
]);

function parameterOf(node: ISourceNode | undefined): ISourceNode | undefined {
  return node?.type === "AssignmentPattern"
    ? (node["left"] as ISourceNode)
    : node;
}

function tupleMembers(place: ISourcePlace): ISourcePlace[] {
  const { node } = place;
  if (node.type === "TSParenthesizedType")
    return tupleMembers({
      ...place,
      node: node["typeAnnotation"] as ISourceNode,
    });
  if (node.type === "TSUnionType")
    return (node["types"] as ISourceNode[]).flatMap((each: ISourceNode) =>
      tupleMembers({ ...place, node: each }),
    );
  return node.type === "TSTupleType" ? [place] : [];
}

/** The joint and site ids of a returned model declaration. */
function modelIds(
  types: ReturnType<typeof createSourceTypes>,
  declared: ISourcePlace,
): string[] {
  const ids: Set<string> = new Set();
  collectModelIds(types, declared, ids);
  return [...ids].sort(order);
}

function collectModelIds(
  types: ReturnType<typeof createSourceTypes>,
  declared: ISourcePlace,
  ids: Set<string>,
): void {
  const { node } = declared;
  if (node.type === "TSParenthesizedType") {
    collectModelIds(
      types,
      { ...declared, node: node["typeAnnotation"] as ISourceNode },
      ids,
    );
    return;
  }
  if (node.type === "TSUnionType") {
    for (const member of node["types"] as ISourceNode[])
      collectModelIds(types, { ...declared, node: member }, ids);
    return;
  }
  if (
    node.type !== "TSTypeReference" ||
    (node["typeName"] as ISourceNode)["name"] !== "IAutoMovieModelDeclaration"
  )
    return;
  const given = (node["typeArguments"] as ISourceNode | null | undefined)?.[
    "params"
  ] as ISourceNode[] | undefined;
  if (given === undefined) return;
  for (const id of types.literals({ ...declared, node: given[0]! }))
    ids.add(id);
}

/**
 * The function of this package that a call hands its parameters to: the first
 * one that creates or declares, or else the last one called.
 */
function builderOf(
  load: (path: string) => ISourceModule | null,
  place: ISourcePlace,
  seen: Set<ISourceNode> = new Set(),
): string | null {
  if (seen.has(place.node)) return null;
  seen.add(place.node);
  if (
    !place.module.path.startsWith("src/models/") &&
    !place.module.path.startsWith("src/primitives/") &&
    !place.module.path.startsWith("src/templates/")
  )
    return `${place.module.path}#${wordOf(place.node["id"])}`;
  // A preset forwarding its complete result to another public operation shares
  // that operation's builder. Calls constructing only a child do not count.
  const body = place.node["body"] as ISourceNode | undefined;
  const statements = body?.["body"] as ISourceNode[] | undefined;
  const last = Array.isArray(statements) ? statements.at(-1) : undefined;
  const result = last?.type === "ReturnStatement" ? last["argument"] as ISourceNode : body;
  if (result?.type === "CallExpression") {
    const target = findSourceName(load, result["callee"] as ISourceNode, place);
    if (
      (target?.module.path.startsWith("src/templates/") ||
        target?.module.path.startsWith("src/primitives/")) &&
      target.node.type === "FunctionDeclaration"
    )
      return builderOf(load, target, seen);
  }
  const called: string[] = [];
  visitSource(place.node["body"], (node: ISourceNode): void => {
    if (node.type !== "CallExpression") return;
    const callee = node["callee"] as ISourceNode;
    // One that takes the finished result of another call only dresses it.
    if ((node["arguments"] as ISourceNode[])[0]?.type === "CallExpression")
      return;
    const found: ISourcePlace | null = findSourceName(load, callee, place);
    if (found !== null && found.module !== place.module) {
      const target: string = `${found.module.path}#${wordOf(callee["property"] ?? callee)}`;
      if (!DETAIL_WRAPPERS.has(target)) called.push(target);
    }
  });
  return (
    called.find((path: string): boolean => /#(create|declare)/.test(path)) ??
    called.at(-1) ??
    null
  );
}

function leaves(
  types: ReturnType<typeof createSourceTypes>,
  place: ISourcePlace,
): Set<string> {
  const all: Set<string> = new Set(types.literals(place));
  for (const each of types.entries(place).values()) {
    for (const value of types.literals(types.value(each) ?? each)) all.add(value);
    for (const value of leaves(types, each)) all.add(value);
  }
  return all;
}

function wordOf(node: unknown): string {
  return String((node as ISourceNode | null)?.["name"]);
}

function order(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
