import type { ITrueTypeName } from "./ITrueTypeName";

/**
 * Text of a name in the first wanted language that the font has, otherwise its first
 * record. A language matches its regions as well: "ko" finds "ko-KR".
 *
 * @reference RFC 4647, 3.3.1 "Basic Filtering", https://www.rfc-editor.org/rfc/rfc4647
 */
export function chooseTrueTypeName(
  names: readonly ITrueTypeName[],
  id: number,
  languages: readonly string[] = [],
): string | null {
  const own: ITrueTypeName[] = names.filter(
    (name: ITrueTypeName): boolean => name.id === id,
  );
  for (const wanted of languages) {
    const range: string = wanted.toLowerCase();
    const found: ITrueTypeName | undefined = own.find(
      ({ language }: ITrueTypeName): boolean =>
        language.toLowerCase() === range ||
        language.toLowerCase().startsWith(range + "-"),
    );
    if (found !== undefined) return found.text;
  }
  return own[0]?.text ?? null;
}
