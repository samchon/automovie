/**
 * What a declared text is.
 *
 * - `word` names nothing the model's repeats rename.
 * - `part` is the id of a part, `contact` that of a joint or a site.
 * - `parts` is the id of a part in a list that means all its copies.
 * - `copy` stands for the ordinal of the copy that holds it.
 */
export type ModelFieldText = "word" | "part" | "parts" | "contact" | "copy";
