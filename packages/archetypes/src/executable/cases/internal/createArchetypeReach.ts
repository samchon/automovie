import type { ISourceModule } from "./ISourceModule";
import type { ISourceNode } from "./ISourceNode";
import { visitSource } from "./visitSource";

/** Kinds of joint a declaration may state. */
const JOINT_KINDS: ReadonlySet<unknown> = new Set(["hinge", "slider", "ball"]);

/** Declaration lists that move parts by a law other than a single joint. */
const MOTION_LISTS: ReadonlySet<string> = new Set([
  "bends",
  "couplings",
  "formings",
  "fragments",
  "lines",
]);

/**
 * Reads which joints, sites and motion laws the files behind a builder write.
 *
 * It follows value imports only, so a type mentioned in passing adds nothing.
 * Every file is read once, however many builders share it.
 *
 * @param load Gives a parsed file, or `null` where there is none.
 * @returns A reader of the file that holds a builder. An id with an interpolated
 *   part is given with `*` in its place. The motion laws are sorted.
 */
export function createArchetypeReach(
  load: (path: string) => ISourceModule | null,
): (root: string) => {
  readonly joints: ReadonlySet<string>;
  readonly sites: ReadonlySet<string>;
  readonly motions: readonly string[];
} {
  const files: Map<string, IFile> = new Map();

  function file(path: string): IFile {
    const known: IFile | undefined = files.get(path);
    if (known !== undefined) return known;
    const own: IFile = { imports: [], joints: [], sites: [], motions: [] };
    files.set(path, own);
    const module: ISourceModule | null = load(path);
    if (module === null) return own;
    for (const imported of module.imports.values())
      if (!imported.typeOnly && imported.path !== null)
        own.imports.push(imported.path);
    visitSource(module.body, (node: ISourceNode): void => {
      if (node.type === "ObjectExpression") readObject(node, own);
    });
    return own;
  }

  return (root: string) => {
    const seen: Set<string> = new Set([root]);
    const reached: IFile[] = [];
    for (const path of seen) {
      const own: IFile = file(path);
      reached.push(own);
      for (const next of own.imports) seen.add(next);
    }
    return {
      joints: new Set(reached.flatMap(({ joints }: IFile): string[] => joints)),
      sites: new Set(reached.flatMap(({ sites }: IFile): string[] => sites)),
      motions: [
        ...new Set(reached.flatMap(({ motions }: IFile): string[] => motions)),
      ].sort(order),
    };
  };
}

/** What one file writes. */
interface IFile {
  imports: string[];
  joints: string[];
  sites: string[];
  motions: string[];
}

function readObject(node: ISourceNode, file: IFile): void {
  const fields: Map<string, ISourceNode> = new Map();
  for (const property of node["properties"] as ISourceNode[]) {
    if (property.type !== "Property" || property["computed"] === true) continue;
    const key = property["key"] as ISourceNode;
    fields.set(
      String(key["name"] ?? key["value"]),
      property["value"] as ISourceNode,
    );
  }
  for (const [name, value] of fields)
    if (
      MOTION_LISTS.has(name) &&
      !(
        value.type === "ArrayExpression" &&
        (value["elements"] as unknown[]).length === 0
      )
    )
      file.motions.push(name);
  const id: string | null = patternOf(unwrap(fields.get("id")));
  const kind: unknown = unwrap(fields.get("kind"))?.["value"];
  if (JOINT_KINDS.has(kind)) {
    file.motions.push(kind as string);
    if (unwrap(fields.get("endless"))?.["value"] === true)
      file.motions.push("endless");
    if (id !== null) file.joints.push(id);
  } else if (id !== null && fields.has("at")) file.sites.push(id);
}

function unwrap(node: ISourceNode | undefined): ISourceNode | undefined {
  let current: ISourceNode | undefined = node;
  while (
    current !== undefined &&
    (current.type === "TSAsExpression" ||
      current.type === "TSSatisfiesExpression" ||
      current.type === "TSNonNullExpression" ||
      current.type === "ParenthesizedExpression")
  )
    current = current["expression"] as ISourceNode;
  return current;
}

function patternOf(node: ISourceNode | undefined): string | null {
  if (node?.type === "Literal") return String(node["value"]);
  if (node?.type !== "TemplateLiteral") return null;
  return (node["quasis"] as { value: { cooked: string } }[])
    .map(({ value }: { value: { cooked: string } }): string => value.cooked)
    .join("*");
}

function order(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
