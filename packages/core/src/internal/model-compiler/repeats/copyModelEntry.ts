import { MODEL_ANCHOR_STARTS } from "../MODEL_ANCHOR_STARTS";

/** The names one copy of a repeat gives what it holds. */
export interface IModelCopy {
  /** Ids of the parts repeated together. */
  readonly parts: ReadonlySet<string>;

  /** Number of the copy. */
  readonly index: number;

  /** Number of the copy after it, or `null` on a course that ends. */
  readonly next: number | null;

  /** The contact that stands at the copy's place on the course. */
  readonly frame: string;
}

/**
 * Copy a declared shape or connection, naming the copy's own parts in place of
 * the repeated ones.
 *
 * Names take the copy's number and the model's own frame becomes the copy's, as
 * the suffix and frame of `replicate` in MuJoCo `da8449a12f`
 * (`src/xml/xml_native_reader.cc`) do for every element it copies. A model
 * inside an `assembly` has names of its own and is kept.
 *
 * @throws {Error} If `copy` names a part that is not repeated with this one or
 *   asks for a next copy on a line, or an anchor stands a copy on the floor.
 */
export function copyModelEntry<T>(value: T, copy: IModelCopy): T {
  return walk(value) as T;

  function walk(entry: unknown): unknown {
    if (Array.isArray(entry)) return entry.map(walk);
    if (typeof entry !== "object" || entry === null) return entry;
    const source: Readonly<Record<string, unknown>> = entry as Readonly<
      Record<string, unknown>
    >;
    if (source.type === "assembly") return source;
    if (source.stands !== undefined)
      throw new Error("a repeated part stands where its course runs");
    const { copy: which, ...fields } = source;
    if (which !== undefined && !repeats(source.part))
      throw new Error(
        `an anchor asks for the ${String(which)} copy of "${String(source.part)}", which is not repeated with it`,
      );
    const index: number | null = which === undefined ? copy.index : copy.next;
    if (index === null)
      throw new Error("the last copy on a line has no next one");
    const result: Record<string, unknown> = {};
    for (const [key, field] of Object.entries(fields))
      if (typeof field === "string")
        result[key] =
          NAMES.has(key) || (key === "contact" && field.includes("/"))
            ? rename(field, index)
            : field;
      else if (Array.isArray(field) && LISTS.has(key))
        result[key] = field.map((one: unknown): unknown =>
          typeof one === "string" ? rename(one, index) : walk(one),
        );
      else result[key] = walk(field);
    if (
      source.part === null &&
      MODEL_ANCHOR_STARTS.every((key) => source[key] === undefined)
    )
      result.contact = copy.frame;
    return result;
  }

  function rename(name: string, index: number): string {
    const whole: string = wholeOf(name);
    return copy.parts.has(whole)
      ? `${whole}-${index}${name.slice(whole.length)}`
      : name;
  }

  function repeats(name: unknown): boolean {
    return typeof name === "string" && copy.parts.has(wholeOf(name));
  }

  /** The repeated part a name starts at, or else the name itself. */
  function wholeOf(name: string): string {
    if (copy.parts.has(name)) return name;
    const cell: string = name.replace(/-\d+$/, "");
    if (copy.parts.has(cell)) return cell;
    for (const part of copy.parts) if (name.startsWith(`${part}/`)) return part;
    return name;
  }
}

/** Fields that name one part. */
const NAMES: ReadonlySet<string> = new Set(["part", "round"]);

/** Fields that list names of parts. */
const LISTS: ReadonlySet<string> = new Set(["parts", "bones", "after", "with"]);
