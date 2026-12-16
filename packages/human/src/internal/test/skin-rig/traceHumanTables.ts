import { stripTypeScriptTypes } from "node:module";
import { posix } from "node:path";
import { parseAst } from "vite";

interface ITableRoute {
  path: string[];
  tables: string[];
}

type NumericRow = number | readonly NumericRow[];

/**
 * Inventory relative runtime dependencies without evaluating preset modules.
 *
 * A path is the shortest static import or re-export route to a module.
 * Compare ordered numeric array literals by value, including signed numbers
 * and row boundaries. Matching a common row needs a provenance check.
 * Computed values, external packages and dynamic imports remain unaudited.
 */
export function traceHumanTables(
  entry: string,
  read: (id: string) => string | undefined,
  reference: ReadonlyMap<string, readonly NumericRow[]>,
): Map<string, ITableRoute> {
  const signatures: Map<string, string[]> = new Map();
  for (const [name, rows] of reference) {
    const key: string = JSON.stringify(rows);
    const names: string[] = signatures.get(key) ?? [];
    names.push(name);
    signatures.set(key, names);
  }
  const routes: Map<string, ITableRoute> = new Map();
  const queue: Map<string, string> = new Map();
  function enqueue(base: string, parents: string[]): void {
    for (const id of base.endsWith(".ts") ? [base] : [base + ".ts", base + "/index.ts"]) {
      if (routes.has(id)) return;
      const source: string | undefined = read(id);
      if (source === undefined) continue;
      routes.set(id, { path: [...parents, id], tables: [] });
      queue.set(id, source);
      return;
    }
    throw new Error("Missing inventory dependency " + base);
  }
  enqueue(entry, []);
  for (const [id, source] of queue) {
    queue.delete(id);
    const route: ITableRoute = routes.get(id)!;
    const program: ReturnType<typeof parseAst> = parseAst(
      stripTypeScriptTypes(source, { mode: "transform" }),
    );
    const tables: Set<string> = new Set();
    function visit(node: unknown): unknown {
      if (typeof node !== "object" || node === null) return undefined;
      if ("type" in node) {
        if (node.type === "Literal" && "value" in node && typeof node.value === "number")
          return node.value;
        if (node.type === "UnaryExpression" && "operator" in node &&
            node.operator === "-" && "argument" in node) {
          const value: unknown = visit(node.argument);
          return typeof value === "number" ? -value : undefined;
        }
        if (node.type === "ArrayExpression" && "elements" in node && Array.isArray(node.elements)) {
          const rows: unknown[] = node.elements.map(visit);
          if (rows.includes(undefined)) return undefined;
          for (const name of signatures.get(JSON.stringify(rows)) ?? []) tables.add(name);
          return rows;
        }
      }
      for (const child of Object.values(node)) visit(child);
      return undefined;
    }
    visit(program);
    route.tables = [...tables];
    for (const statement of program.body) {
      if (!("source" in statement)) continue;
      const specifier: unknown = statement.source?.value;
      if (typeof specifier !== "string" || !specifier.startsWith(".")) continue;
      enqueue(posix.join(posix.dirname(id), specifier), route.path);
    }
  }
  return routes;
}
