/**
 * What a declared text is.
 *
 * - `word` names nothing the model's repeats rename.
 * - `part` is the id of a part, `contact` that of a joint or a site. In a list, a part
 *   that another repeat copies stands for all its copies.
 * - `parts` is the id of a part in a list that means all its copies, within the repeat
 *   that copies it too.
 * - `joint` is the id of a joint, of the copy that the `which` beside it says. That one is read
 *   with the name and left out.
 * - `copy` stands for the ordinal of the copy that holds it.
 */
export type ModelFieldText = "word" | "part" | "parts" | "contact" | "joint" | "which" | "copy";
