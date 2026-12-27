import type { INameUses } from "./INameUses";
import { collectNameUses } from "./collectNameUses.ts";
import { selectUnusedNames } from "./selectUnusedNames.ts";

/**
 * Read each source once and retain only words that can decide a public name.
 * A whole owner in one text and a member's word in another count together,
 * as long as both occur outside the package that declares the name.
 */
export function unusedByPackage(
  names: ReadonlyMap<string, readonly string[]>,
  sources: Iterable<{ readonly owner: string | null; readonly program: boolean; readonly text: string }>,
): Map<string, string[]> {
  const uses: INameUses<Owners> = {
    words: new Map(),
    whole: new Map(),
    members: new Map(),
  };
  for (const group of names.values())
    for (const name of group) {
      const parts = name.split(".");
      const word = parts.at(-1)!;
      uses.words.set(word, undefined);
      if (parts.length === 1) continue;
      const object = parts.at(-2)!;
      uses.whole.set(object, undefined);
      uses.members.set(`${object}.${word}`, undefined);
    }

  let owner: string | null;
  const record = (table: Owners) => ({
    add(word: string): void {
      if (!table.has(word)) return;
      const previous = table.get(word);
      if (previous === undefined) table.set(word, owner);
      else if (previous !== null && previous !== owner) table.set(word, null);
    },
  });
  const sink = {
    words: record(uses.words),
    whole: record(uses.whole),
    members: record(uses.members),
  };
  for (const source of sources) {
    owner = source.owner;
    if (owner !== null && names.size === 1 && names.has(owner)) continue;
    collectNameUses(sink, source.text, source.program);
  }
  const unused = new Map<string, string[]>();
  for (const [folder, own] of names) {
    const outside = (table: Owners) => ({
      has(word: string): boolean {
        const from = table.get(word);
        return from !== undefined && from !== folder;
      },
    });
    unused.set(
      folder,
      selectUnusedNames(own, {
        words: outside(uses.words),
        whole: outside(uses.whole),
        members: outside(uses.members),
      }),
    );
  }
  return unused;
}

/** A name is unseen, used in one package, or used outside every individual package (null). */
type Owners = Map<string, string | null | undefined>;
