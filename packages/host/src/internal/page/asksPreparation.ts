/**
 * Whether a module asks to be prepared before its page loads: its text begins
 * with the directive `"use prepared"`, alone or among other directives.
 *
 * A directive is a string that stands as a statement before every other one
 * (ECMAScript, "Directive Prologues and the Use Strict Directive"). Comments
 * and a `#!` line may come before it, and it does nothing where no host reads
 * it.
 */
export function asksPreparation(source: string): boolean;
export function asksPreparation(source: string, partial: true): boolean | undefined;
export function asksPreparation(source: string, partial = false): boolean | undefined {
  let rest: string = source.replace(/^\uFEFF?(?:#![^\r\n]*)?/u, "");
  for (;;) {
    const blank: RegExpExecArray | null = BLANK.exec(rest);
    if (blank !== null) {
      rest = rest.slice(blank[0].length);
      continue;
    }
    const directive: RegExpExecArray | null = DIRECTIVE.exec(rest);
    if (directive === null)
      return partial && /^(?:$|["'/#\uFFFD])/u.test(rest) ? undefined : false;
    if (partial && directive[0].length === rest.length && !rest.endsWith(";"))
      return undefined;
    if (directive[1]!.slice(1, -1) === "use prepared") return true;
    rest = rest.slice(directive[0].length);
  }
}

/** Space and comments. */
const BLANK: RegExp = /^(?:\s+|\/\/[^\r\n]*|\/\*[\s\S]*?\*\/)/u;

/** One string statement, ended by a semicolon, a line or the text. */
const DIRECTIVE: RegExp =
  /^("(?:[^"\\\r\n]|\\.)*"|'(?:[^'\\\r\n]|\\.)*')[ \t]*(?:;|(?=[\r\n]|\/\/|$))/u;
