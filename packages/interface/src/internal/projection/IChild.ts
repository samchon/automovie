/** Preserve the value of a present key across nullable branches. */
export type IChild<Value, Name> = Value extends object
  ? Name extends keyof Value ? Value[Name] : never
  : never;
