/**
 * The read model names each kind selects from in `MODELS`, `never` for a kind
 * without read models.
 */
export interface IKindModels {
  book: never;
  paper: never;
  pen: never;
  clipboard: "56055" | "604037";
  map: never;
}
