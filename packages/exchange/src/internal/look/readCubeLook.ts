import type {
  IAutoMovieFilmLook,
  IAutoMovieFilmOptics,
} from "@automovie/interface";

/** A table of the file while it is read. */
interface ICubeTable {
  readonly name: "LUT_1D" | "LUT_3D";
  readonly size: number;
  minimum?: IAutoMovieFilmOptics.IChannels;
  maximum?: IAutoMovieFilmOptics.IChannels;
}

/** The largest size the format allows for each table, which bounds the memory. */
const LARGEST: { readonly [Name in ICubeTable["name"]]: number } = {
  LUT_1D: 65_536,
  LUT_3D: 256,
};

const NUMBER: RegExp = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;

/**
 * Read the text of a `.cube` file.
 *
 * Header lines may stand in any order before the values. The format's own files
 * hold one table; a file that holds both, as some grading programs write it,
 * states the values of the one-dimensional table first and gives each table its
 * range by `LUT_1D_INPUT_RANGE` and `LUT_3D_INPUT_RANGE`.
 *
 * @reference Adobe, "Cube LUT Specification", version 1.0, 2013: keywords, the
 *   sizes 2 to 65536 and 2 to 256, and red varying fastest.
 * @throws At the first line the format does not allow, naming it, and for a
 *   number of values other than the sizes ask for.
 */
export function readCubeLook(
  text: string,
  input: IAutoMovieFilmLook["input"],
): IAutoMovieFilmLook {
  const tables: ICubeTable[] = [];
  const ranges: Map<string, IAutoMovieFilmOptics.IChannels> = new Map();
  const values: number[] = [];
  let line: number = 0;
  function fail(reason: string): never {
    throw new Error(`Line ${line} of the .cube file ${reason}`);
  }
  function numbers(words: readonly string[], count: number): number[] {
    if (words.length !== count || !words.every((word: string): boolean => NUMBER.test(word)))
      fail(`must hold ${count} ${count === 1 ? "number" : "numbers"}, but it reads "${words.join(" ").slice(0, 80)}"`);
    return words.map(Number);
  }
  const channels = (value: readonly number[]): IAutoMovieFilmOptics.IChannels => ({
    r: value[0]!,
    g: value[1]!,
    b: value[2]!,
  });
  let room: number = 0;
  for (const raw of text.replace(/^\uFEFF/, "").split(/\r\n|\n|\r/)) {
    ++line;
    const content: string = raw.trim();
    if (content === "" || content.startsWith("#")) continue;
    const [word, ...rest]: string[] = content.split(/\s+/);
    if (NUMBER.test(word!)) {
      if (tables.length === 0) fail("holds a value before the size of a table");
      if (values.length === room) fail("holds a value more than the sizes ask for");
      values.push(...numbers([word!, ...rest], 3));
      continue;
    }
    if (values.length !== 0) fail(`holds ${word} after the values began`);
    if (word === "TITLE") continue;
    if (word === "LUT_1D_SIZE" || word === "LUT_3D_SIZE") {
      const name: ICubeTable["name"] = word === "LUT_1D_SIZE" ? "LUT_1D" : "LUT_3D";
      const size: number = numbers(rest, 1)[0]!;
      if (!Number.isInteger(size) || size < 2 || size > LARGEST[name])
        fail(`gives ${word} ${size}, but it must be an integer from 2 to ${LARGEST[name]}`);
      if (tables.some((table: ICubeTable): boolean => table.name === name)) fail(`repeats ${word}`);
      tables.push({ name, size });
      room += 3 * (name === "LUT_1D" ? size : size ** 3);
    } else if (word === "DOMAIN_MIN" || word === "DOMAIN_MAX")
      ranges.set(word, channels(numbers(rest, 3)));
    else if (word === "LUT_1D_INPUT_RANGE" || word === "LUT_3D_INPUT_RANGE") {
      const [first, last]: number[] = numbers(rest, 2);
      const name: string = word.slice(0, "LUT_1D".length);
      ranges.set(`${name} minimum`, channels([first!, first!, first!]));
      ranges.set(`${name} maximum`, channels([last!, last!, last!]));
    } else fail(`starts with the unknown keyword ${word}`);
  }
  if (tables.length === 0) throw new Error("The .cube file gives no LUT_1D_SIZE and no LUT_3D_SIZE");
  if (values.length !== room)
    throw new Error(`The .cube file needs ${room / 3} lines of values, but it has ${values.length / 3}`);
  if (tables.length === 2 && (ranges.has("DOMAIN_MIN") || ranges.has("DOMAIN_MAX")))
    throw new Error("The .cube file holds two tables, so DOMAIN_MIN and DOMAIN_MAX do not say which of them they belong to");
  function table(name: ICubeTable["name"], from: number): IAutoMovieFilmLook.ITable | undefined {
    const held: ICubeTable | undefined = tables.find((entry: ICubeTable): boolean => entry.name === name);
    if (held === undefined) return undefined;
    const minimum: IAutoMovieFilmOptics.IChannels | undefined =
      ranges.get(`${name} minimum`) ?? ranges.get("DOMAIN_MIN");
    const maximum: IAutoMovieFilmOptics.IChannels | undefined =
      ranges.get(`${name} maximum`) ?? ranges.get("DOMAIN_MAX");
    for (const channel of ["r", "g", "b"] as const)
      if ((minimum?.[channel] ?? 0) >= (maximum?.[channel] ?? 1))
        throw new Error(`The range of ${name} in the .cube file does not rise in channel ${channel}`);
    return {
      size: held.size,
      ...(minimum === undefined ? {} : { minimum }),
      ...(maximum === undefined ? {} : { maximum }),
      values: values.slice(from, from + 3 * (name === "LUT_1D" ? held.size : held.size ** 3)),
    };
  }
  const curves: IAutoMovieFilmLook.ITable | undefined = table("LUT_1D", 0);
  const lattice: IAutoMovieFilmLook.ITable | undefined = table("LUT_3D", curves?.values.length ?? 0);
  return {
    input,
    ...(curves === undefined ? {} : { curves }),
    ...(lattice === undefined ? {} : { lattice }),
  };
}
