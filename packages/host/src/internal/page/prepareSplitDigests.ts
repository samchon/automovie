import type * as Esbuild from "esbuild";
import * as path from "node:path";

import { hashText } from "../file/hashText";

/**
 * Digest the entries of one split build, each with all parts that it reaches.
 *
 * Entries share parts, so each part is digested once, with the parts that it
 * imports named by their place among its imports. An entry's digest then holds
 * the digest of each part that it reaches and how these import each other. The
 * name of a part, which its content decides, is in neither.
 *
 * @param outputs The build's own description of its files.
 * @param texts Their texts by the same names.
 * @returns For an entry's name, the digest, or null when a part is missing.
 */
export function prepareSplitDigests(
  outputs: Readonly<Record<string, Pick<Esbuild.Metafile["outputs"][string], "imports">>>,
  texts: ReadonlyMap<string, string>,
): (entry: string) => string | null {
  const parts: Map<string, IPart | null> = new Map();

  function read(name: string): IPart | null {
    const text: string | undefined = texts.get(name);
    const found: (typeof outputs)[string] | undefined = Object.hasOwn(outputs, name)
      ? outputs[name]
      : undefined;
    if (text === undefined || found === undefined) return null;
    const externals: string[] = [];
    const imports: Set<string> = new Set();
    for (const { path: target, external } of found.imports)
      if (external) externals.push(target);
      else imports.add(target);
    let plain: string = text;
    let place: number = 0;
    for (const target of imports) {
      const relative: string = path.posix.relative(path.posix.dirname(name), target);
      const written: string = relative.startsWith(".") ? relative : `./${relative}`;
      plain = plain.split(written).join(`./__automovie_chunk_${place++}__.js`);
    }
    return {
      digest: hashText(JSON.stringify([plain, externals])),
      imports: [...imports],
    };
  }

  function partOf(name: string): IPart | null {
    let part: IPart | null | undefined = parts.get(name);
    if (part === undefined) parts.set(name, part = read(name));
    return part;
  }

  return (entry: string): string | null => {
    // The place of each part in the order in which the entry reaches it.
    const places: Map<string, number> = new Map([[entry, 0]]);
    const reached: [digest: string, imports: number[]][] = [];
    // A map gives what is added while it is walked.
    for (const name of places.keys()) {
      const part: IPart | null = partOf(name);
      if (part === null) return null;
      reached.push([
        part.digest,
        part.imports.map((target: string): number => {
          let place: number | undefined = places.get(target);
          if (place === undefined) places.set(target, place = places.size);
          return place;
        }),
      ]);
    }
    return hashText(JSON.stringify(reached));
  };
}

/** One emitted file, whatever the files that it imports are named. */
interface IPart {
  readonly digest: string;

  /** The names of the emitted files that it imports. */
  readonly imports: readonly string[];
}
