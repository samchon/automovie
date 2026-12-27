import type {
  IAutoMovieFilmLook,
  IAutoMovieFilmOptics,
} from "@automovie/interface";

import type { AutoMovieIngestCubeLook } from "../../look/AutoMovieIngestCubeLook";
import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";

/** A table of the file while it is read. */
interface ICubeTable {
  readonly name: "LUT_1D" | "LUT_3D";
  readonly size: number;
}

/** The largest size the format allows for each table, which bounds the memory. */
const LARGEST: { readonly [Name in ICubeTable["name"]]: number } = {
  LUT_1D: 65_536,
  LUT_3D: 256,
};

/**
 * Read the text of a `.cube` file.
 *
 * Header lines may stand in any order before the values. The format's own files
 * hold one table; a file that holds both, as some grading programs write it,
 * states the values of the one-dimensional table first and gives each table its
 * range by `LUT_1D_INPUT_RANGE` and `LUT_3D_INPUT_RANGE`.
 *
 * A line that the format does not allow is ignored, the first of two equal keywords
 * counts, and an entry without a usable value leaves its colour as it is. Findings
 * name each.
 *
 * @reference Adobe, "Cube LUT Specification", version 1.0, 2013: keywords, the
 *   sizes 2 to 65536 and 2 to 256, and red varying fastest.
 * @throws For a file without the usable size of a table, whose values then have no
 *   meaning.
 */
export function readCubeLook(
  text: string,
  input: IAutoMovieFilmLook["input"],
): AutoMovieIngestCubeLook.ILook {
  const tables: ICubeTable[] = [];
  const ranges: Map<string, IAutoMovieFilmOptics.IChannels> = new Map();
  /** One entry for each component, `undefined` for a line without three numbers. */
  const values: (number | undefined)[] = [];
  const told: Map<string, { line: number; count: number }> = new Map();
  let line: number = 0;
  let room: number = 0;
  /** Keeps the first line of one reason and counts the others. */
  function tell(reason: string): void {
    const before: { line: number; count: number } | undefined = told.get(
      reason,
    );
    if (before === undefined) told.set(reason, { line, count: 1 });
    else ++before.count;
  }
  function numbers(words: readonly string[], count: number): number[] | null {
    if (words.length !== count) return null;
    const read: number[] = [];
    for (const word of words) {
      if (!NUMBER.test(word)) return null;
      const value: number = Number(word);
      // A decimal exponent can overflow binary64.
      if (Math.abs(value) === Infinity) return null;
      read.push(value);
    }
    return read;
  }
  function range(name: string, value: readonly number[]): void {
    if (ranges.has(name)) tell(`${name} stands there again and was ignored.`);
    else ranges.set(name, { r: value[0]!, g: value[1]!, b: value[2]! });
  }
  function header(word: string, rest: readonly string[]): void {
    if (word === "TITLE") return;
    const wanted: number =
      word.endsWith("SIZE") ? 1 : word.endsWith("INPUT_RANGE") ? 2 : 3;
    const read: number[] | null = numbers(rest, wanted);
    if (read === null)
      return tell(
        `${word} needs ${wanted} ${wanted === 1 ? "number" : "numbers"} and was ignored.`,
      );
    if (word === "DOMAIN_MIN") return range("DOMAIN minimum", read);
    if (word === "DOMAIN_MAX") return range("DOMAIN maximum", read);
    const name: ICubeTable["name"] = word.startsWith("LUT_1D")
      ? "LUT_1D"
      : "LUT_3D";
    if (word.endsWith("INPUT_RANGE")) {
      const [first, last]: number[] = read;
      range(`${name} minimum`, [first!, first!, first!]);
      range(`${name} maximum`, [last!, last!, last!]);
      return;
    }
    const size: number = read[0]!;
    if (!Number.isInteger(size) || size < 2 || size > LARGEST[name])
      return tell(
        `${word} is ${size}, but it must be an integer from 2 to ${LARGEST[name]}. The table was left out.`,
      );
    if (tables.some((table: ICubeTable): boolean => table.name === name))
      return tell(`${word} stands there again and was ignored.`);
    tables.push({ name, size });
    room += 3 * (name === "LUT_1D" ? size : size * size * size);
  }
  for (const raw of text.replace(/^\uFEFF/, "").split(/\r\n|\n|\r/)) {
    ++line;
    const content: string = raw.trim();
    if (content === "" || content.startsWith("#")) continue;
    const words: string[] = content.split(/\s+/);
    const word: string = words[0]!;
    if (KEYWORD.test(word)) {
      if (values.length === 0) header(word, words.slice(1));
      else tell(`${word} stands after the values began and was ignored.`);
    } else if (values.length === 0 && !NUMBER.test(word))
      tell(`The keyword ${JSON.stringify(word.slice(0, 80))} is unknown and was ignored.`);
    else if (tables.length === 0)
      tell("A value stands before the size of any table and was ignored.");
    else if (values.length === room)
      tell("A value stands behind those that the sizes ask for and was ignored.");
    else {
      const read: number[] | null = numbers(words, 3);
      if (read === null)
        tell("A value is not three numbers. It leaves its colour as it is.");
      values.push(...(read ?? [undefined, undefined, undefined]));
    }
  }
  const findings: IAutoMovieGltfInspection.IFinding[] = [...told].map(
    ([reason, { line: first, count }]): IAutoMovieGltfInspection.IFinding => ({
      path: `line ${first}`,
      reason: count === 1 ? reason : `${reason} ${count} lines are so.`,
    }),
  );
  if (tables.length === 0)
    throw new Error(
      [
        "The .cube file gives no usable LUT_1D_SIZE or LUT_3D_SIZE.",
        ...findings.map(({ path, reason }): string => `${path}: ${reason}`),
      ].join(" "),
    );
  if (
    tables.length === 2 &&
    (ranges.has("DOMAIN minimum") || ranges.has("DOMAIN maximum"))
  )
    findings.push({
      path: "DOMAIN",
      reason:
        "The file holds two tables and does not say which of them it means. It was taken for each table without a range of its own.",
    });

  function table(
    name: ICubeTable["name"],
    from: number,
  ): IAutoMovieFilmLook.ITable | undefined {
    const held: ICubeTable | undefined = tables.find(
      (entry: ICubeTable): boolean => entry.name === name,
    );
    if (held === undefined) return undefined;
    const { size }: ICubeTable = held;
    let minimum: IAutoMovieFilmOptics.IChannels | undefined =
      ranges.get(`${name} minimum`) ?? ranges.get("DOMAIN minimum");
    let maximum: IAutoMovieFilmOptics.IChannels | undefined =
      ranges.get(`${name} maximum`) ?? ranges.get("DOMAIN maximum");
    const channels: readonly (keyof IAutoMovieFilmOptics.IChannels)[] = [
      "r",
      "g",
      "b",
    ];
    const flat: string[] = channels.filter(
      (channel): boolean => (minimum?.[channel] ?? 0) >= (maximum?.[channel] ?? 1),
    );
    if (flat.length !== 0) {
      minimum = undefined;
      maximum = undefined;
      findings.push({
        path: name,
        reason: `The range of the table does not rise in ${flat.join(", ")}. The range from 0 to 1 was taken.`,
      });
    }
    // Red advances every entry, green every row and blue every plane.
    const strides: readonly number[] = [1, size, size * size];
    const entries: number = name === "LUT_1D" ? size : size * size * size;
    const present: number = Math.min(
      entries,
      Math.max(0, (values.length - from) / 3),
    );
    if (present < entries)
      findings.push({
        path: name,
        reason: `The table needs ${entries} lines of values, but ${present} are there. The missing ones leave their colour as it is.`,
      });
    const filled: number[] = new Array<number>(3 * entries);
    for (let index: number = 0; index < filled.length; ++index) {
      const stored: number | undefined = values[from + index];
      if (stored !== undefined) {
        filled[index] = stored;
        continue;
      }
      const component: number = index % 3;
      const entry: number = (index - component) / 3;
      const place: number =
        name === "LUT_1D"
          ? entry
          : Math.floor(entry / strides[component]!) % size;
      const first: number = minimum?.[channels[component]!] ?? 0;
      const last: number = maximum?.[channels[component]!] ?? 1;
      filled[index] = first + ((last - first) * place) / (size - 1);
    }
    return {
      size,
      ...(minimum === undefined ? {} : { minimum }),
      ...(maximum === undefined ? {} : { maximum }),
      values: filled,
    };
  }
  const curves: IAutoMovieFilmLook.ITable | undefined = table("LUT_1D", 0);
  const lattice: IAutoMovieFilmLook.ITable | undefined = table(
    "LUT_3D",
    curves?.values.length ?? 0,
  );
  return {
    input,
    ...(curves === undefined ? {} : { curves }),
    ...(lattice === undefined ? {} : { lattice }),
    ...(findings.length === 0 ? {} : { findings }),
  };
}

const NUMBER: RegExp = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;

const KEYWORD: RegExp =
  /^(TITLE|LUT_[13]D_(SIZE|INPUT_RANGE)|DOMAIN_(MIN|MAX))$/;
