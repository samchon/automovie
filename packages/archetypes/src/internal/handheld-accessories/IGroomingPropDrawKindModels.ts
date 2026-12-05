/**
 * The read model names each kind selects from in `MODELS`, `never` for a kind
 * without read models.
 */
export interface IGroomingPropDrawKindModels {
  tissue: never;
  comb: never;
  toothbrush: never;
  tube:
    | "alltub13_5"
    | "alltub19"
    | "alltub22"
    | "alltub25"
    | "alltub28"
    | "alltub30"
    | "alltub35"
    | "alltub38"
    | "alltub40"
    | "alltub50";
  razor: "edwinJagger" | "gilletteMach3";
  lipstick: never;
}
