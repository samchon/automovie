/**
 * Form of authored data that is more than a number or a word: a kind of value, words to
 * choose from, a list, a record of known or of any names, or a value that may be null or, in a record, absent.
 */
export type HumanParameterForm =
  | "number"
  | "string"
  | "boolean"
  | readonly string[]
  | { readonly list: HumanParameterForm }
  | { readonly fields: Readonly<Record<string, HumanParameterForm>> }
  | { readonly named: HumanParameterForm }
  | { readonly nullable: HumanParameterForm }
  | { readonly optional: HumanParameterForm };
