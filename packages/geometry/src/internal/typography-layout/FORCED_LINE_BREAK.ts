/** The characters that end a paragraph, by rules LB4 and LB5 of Annex #14. */
export const FORCED_LINE_BREAK: RegExp = /\r\n|[\n\r\v\f\u0085\u2028\u2029]/u;
