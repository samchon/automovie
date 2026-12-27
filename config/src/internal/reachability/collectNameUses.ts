import type { INameUses } from "./INameUses";

/**
 * Add the names of one text to `uses`.
 *
 * A comment of a program uses nothing. A page counts whole, since it teaches what it
 * names. An import that renames nothing brings a name without using its members, so
 * the name does not stand whole there.
 *
 * @param uses What the texts before it gave, which grows.
 * @param text The source or page.
 * @param program Whether it is a program, whose comments go.
 */
export function collectNameUses(
  uses: INameUses<{ add(name: string): void }>,
  text: string,
  program: boolean,
): void {
  const read: string = program
    ? text.replace(
        TEXT_OR_COMMENT,
        (_: string, literal?: string): string => literal ?? " ",
      )
    : text;
  for (const [word] of read.matchAll(WORD)) uses.words.add(word);
  const body: string = read.replace(IMPORT, (clause: string): string =>
    /\sas\s/u.test(clause) ? clause : " ",
  );
  let last: string | null = null;
  let end: number = 0;
  for (const { 0: name, index } of body.matchAll(WORD)) {
    if (last !== null)
      if (DOT.test(body.slice(end, index))) uses.members.add(`${last}.${name}`);
      else uses.whole.add(last);
    last = name;
    end = index + name.length;
  }
  if (last !== null) uses.whole.add(last);
}

/** A string, which stays, or a comment. */
const TEXT_OR_COMMENT: RegExp =
  /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*/gu;

const WORD: RegExp = /[A-Za-z_$][\w$]*/gu;

const IMPORT: RegExp = /\bimport\s[^;"']*?\sfrom\s*["'][^"'\n]*["']/gu;

/** What stands between a name and its member, over line breaks too. */
const DOT: RegExp = /^\s*\??\.\s*$/u;
