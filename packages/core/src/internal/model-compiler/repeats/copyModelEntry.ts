import { MODEL_ANCHOR_STARTS } from "../MODEL_ANCHOR_STARTS";
import { wholeModelName } from "./wholeModelName";

/** The names one copy of a repeat gives what it holds. */
export interface IModelCopy {
  /** Ids of the parts repeated together. */
  readonly parts: ReadonlySet<string>;

  /** Ids of the joints and sites repeated with them. */
  readonly contacts: ReadonlySet<string>;

  /** Number of the copy. */
  readonly index: number;

  /** Number of the copy after it, or `null` on a course that ends. */
  readonly next: number | null;

  /** The contact that stands at the copy's place on the course. */
  readonly frame: string;
}

/**
 * Copy a declared shape, connection, joint or site, naming the copy's own parts,
 * joints and sites in place of the repeated ones.
 *
 * Names take the copy's number and the model's own frame becomes the copy's, as
 * the suffix and frame of `replicate` in MuJoCo `da8449a12f`
 * (`src/xml/xml_native_reader.cc`) do for every element it copies and every
 * element that refers to one. A model inside an `assembly` has names of its own
 * and is kept, and so is an anchor on the first or last copy.
 *
 * @throws {Error} If `copy` names what is not repeated with this one or asks for
 *   a next copy on a course that ends, or an anchor stands a copy on the floor.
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
    const result: Record<string, unknown> = {};
    if (which === "first" || which === "last") {
      for (const [key, field] of Object.entries(source))
        result[key] = walk(field);
      return result;
    }
    if (which !== undefined && !repeats(source))
      throw new Error(
        `an anchor asks for the next copy of "${String(source.contact ?? source.part)}", which is not repeated with it`,
      );
    const index: number | null = which === undefined ? copy.index : copy.next;
    if (index === null)
      throw new Error("the last copy of a course that ends has no next one");
    for (const [key, field] of Object.entries(fields))
      if (typeof field === "string")
        result[key] = PARTS.has(key)
          ? namePart(field, index)
          : CONTACTS.has(key)
            ? nameContact(field, index)
            : field;
      else if (Array.isArray(field) && LISTS.has(key))
        result[key] = field.map((one: unknown): unknown =>
          typeof one === "string" ? namePart(one, index) : walk(one),
        );
      else result[key] = walk(field);
    if (
      source.part === null &&
      MODEL_ANCHOR_STARTS.every((key) => source[key] === undefined)
    )
      result.contact = copy.frame;
    return result;
  }

  function namePart(name: string, index: number): string {
    const whole: string | null = wholeModelName(copy.parts, name);
    return whole === null
      ? name
      : `${whole}-${index}${name.slice(whole.length)}`;
  }

  /** A joint or site of the copy, or one inside a part of it. */
  function nameContact(name: string, index: number): string {
    if (copy.contacts.has(name)) return `${name}${index}`;
    return name.includes("/") ? namePart(name, index) : name;
  }

  function repeats({
    part,
    contact,
  }: Readonly<Record<string, unknown>>): boolean {
    return (
      (typeof part === "string" && wholeModelName(copy.parts, part) !== null) ||
      (typeof contact === "string" && copy.contacts.has(contact))
    );
  }
}

/** Fields that name one part. */
const PARTS: ReadonlySet<string> = new Set([
  "part",
  "round",
  "through",
  "materialPart",
]);

/** Fields that name one joint or site. */
const CONTACTS: ReadonlySet<string> = new Set(["id", "rides", "contact"]);

/** Fields that list names of parts. */
const LISTS: ReadonlySet<string> = new Set([
  "parts",
  "bones",
  "after",
  "with",
  "carries",
  "clear",
]);
