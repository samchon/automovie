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
  uses: INameUses,
  text: string,
  program: boolean,
): void {
  const read: string = program
    ? text.replace(TEXT_OR_COMMENT, (_: string, literal?: string): string => literal ?? " ")
    : text;
  for (const [word] of read.matchAll(WORD)) uses.words.add(word);
  const body: string = read.replace(IMPORT, (clause: string): string =>
    /\sas\s/u.test(clause) ? clause : " ");
  for (const [chain] of body.matchAll(CHAIN)) {
    const names: string[] = chain.split(/\s*\??\.\s*/u);
    uses.whole.add(names[names.length - 1]!);
    for (let i: number = 1; i < names.length; ++i)
      uses.members.add(`${names[i - 1]!}.${names[i]!}`);
  }
}

/** A string, which stays, or a comment. */
const TEXT_OR_COMMENT: RegExp =
  /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*/gu;

const WORD: RegExp = /[A-Za-z_$][\w$]*/gu;

const IMPORT: RegExp = /\bimport\s[^;"']*?\sfrom\s*["'][^"'\n]*["']/gu;

/** Names joined by dots, over line breaks too. */
const CHAIN: RegExp = /[A-Za-z_$][\w$]*(?:\s*\??\.\s*[A-Za-z_$][\w$]*)*/gu;
