import { listStagedCases } from "@automovie/motions/src/executable/cases/staged/listStagedCases";

let listed: ReadonlyMap<string, stagedCases.ICase> | undefined;

/** The staged cases of the motions by their names, listed once and only when somebody asks. */
export function stagedCases(): ReadonlyMap<string, stagedCases.ICase> {
  return (listed ??= new Map(listStagedCases().map((one) => [one.name, one])));
}
export namespace stagedCases {
  export type ICase = ReturnType<typeof listStagedCases>[number];
}
