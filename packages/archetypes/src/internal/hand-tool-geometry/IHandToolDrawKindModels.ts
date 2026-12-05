/**
 * The read model names each kind selects from in `MODELS`, `never` for a kind
 * without read models.
 */
export interface IHandToolDrawKindModels {
  hammer: never;
  saw: never;
  screwdriver: never;
  spoon: never;
  fork: never;
  ladle: never;
  knife: "eichenlaub" | "robertWelch";
  primingWire: never;
}
