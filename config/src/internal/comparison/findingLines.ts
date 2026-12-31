import { plain } from "./plain.ts";
import { sameContent } from "./sameContent.ts";

/** Show only differing fields on otherwise identical lines, in input order. */
export function findingLines(
  faults: readonly {
    readonly label: string;
    readonly finding: { readonly path: string; readonly reason: string };
  }[],
): string[] {
  const groups = new Map<string, number[]>();
  const lines = faults.map(({ label, finding }, index) => {
    const line = escapeLine(`${label}: ${finding.path}: ${finding.reason}`);
    const indices = groups.get(line);
    if (indices) indices.push(index);
    else groups.set(line, [index]);
    return line;
  });
  for (const indices of groups.values()) {
    if (indices.length === 1) continue;
    const rows = indices.map((index) => faults[index]!.finding);
    const differences = new Map<string, unknown[]>();
    collect(rows, "", new Set(), differences);
    for (const path of [...differences.keys()].sort(compare)) {
      const values = differences.get(path)!;
      indices.forEach((index, i) => {
        const text = escapeLine(describe(values[i], new Set()));
        lines[index] += ` ${escapeLine(path)}=${text.length > LIMIT ? text.slice(0, LIMIT) + "…[cut]" : text}`;
      });
    }
  }
  return new Set(lines).size === lines.length
    ? lines : lines.map((line, index) => `${index + 1}. ${line}`);
}

/** Keep a single field within 160 characters before the cut marker. */
const LIMIT = 160;
const MISSING = Symbol("missing");
const UNREADABLE = Symbol("unreadable");

function compare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function escapeLine(value: string): string {
  return value.replaceAll("\r", "\\r").replaceAll("\n", "\\n")
    .replaceAll("\u2028", "\\u2028").replaceAll("\u2029", "\\u2029");
}

function collect(
  values: unknown[],
  path: string,
  parents: Set<unknown>,
  differences: Map<string, unknown[]>,
): void {
  if (values.every((value) => sameContent(value, values[0]))) return;
  try {
    if (values.every(plain) && values.every((value) =>
      !parents.has(value) && Array.isArray(value) === Array.isArray(values[0]))) {
      const keys = new Set(values.flatMap((value) => Object.keys(value)));
      const seen = new Set([...parents, ...values]);
      for (const key of keys) {
        const items = values.map((value) => {
          try {
            return Object.hasOwn(value, key) ? value[key] : MISSING;
          } catch {
            return UNREADABLE;
          }
        });
        collect(items, path ? path + "." + key : key, seen, differences);
      }
      return;
    }
  } catch {
    // A proxy may refuse enumeration. Format the field itself below.
  }
  differences.set(path, values);
}

function describe(value: unknown, parents: Set<object>): string {
  if (value === MISSING) return "[missing]";
  if (value === UNREADABLE) return "[unreadable]";
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "number" && Object.is(value, -0)) return "-0";
  if (typeof value === "function") return "[Function]";
  if (typeof value !== "object" || value === null) return String(value);
  if (parents.has(value)) return "[circular]";
  parents.add(value);
  const show = (entry: unknown): string => describe(entry, parents);
  try {
    if (Array.isArray(value)) return "[" + value.map(show).join(", ") + "]";
    if (value instanceof Map)
      return "Map(" + [...value].map(([key, item]) => show(key) + " => " + show(item)).join(", ") + ")";
    if (value instanceof Set) return "Set(" + [...value].map(show).join(", ") + ")";
    if (plain(value)) return "{" + Object.keys(value).sort(compare)
      .map((key) => JSON.stringify(key) + ": " + show(value[key])).join(", ") + "}";
    return Object.prototype.toString.call(value);
  } catch {
    return "[unreadable]";
  } finally {
    parents.delete(value);
  }
}
