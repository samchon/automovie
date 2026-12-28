import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

/**
 * Put the findings of a further answer about one model beside those of the first one.
 *
 * Every product repeats what is wrong with its model, so a finding that is told already is
 * left out.
 */
export function joinFindings<Value, Finding extends IAutoMovieError>(
  first: IAutoMovieResult<Value, Finding, Value | null>,
  further: IAutoMovieResult<unknown, Finding, unknown>,
): IAutoMovieResult<Value, Finding, Value | null> {
  if (further.success && !further.warnings?.length) return first;
  const known: Finding[] = first.success ? [] : [...first.errors];
  const errors: Finding[] = addUnknown(known, further.success ? [] : further.errors);
  const warnings: Finding[] = addUnknown([...(first.warnings ?? [])], further.warnings ?? []);
  const beside = warnings.length > 0 ? { warnings } : {};
  return errors.length === 0 && first.success
    ? { ...first, ...beside }
    : { success: false, value: first.value, errors, ...beside };
}

function addUnknown<Finding extends IAutoMovieError>(
  known: Finding[],
  found: readonly Finding[],
): Finding[] {
  if (found.length === 0) return known;
  const names: Set<string> = new Set(known.map(nameOf));
  for (const finding of found) {
    const name: string = nameOf(finding);
    if (names.has(name)) continue;
    names.add(name);
    known.push(finding);
  }
  return known;
}

/** What a finding says and of what. */
function nameOf({ domain, kind, path, reason }: IAutoMovieError): string {
  return JSON.stringify([domain, kind, path, reason]);
}
