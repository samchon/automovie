/** Named numbers of one body, or lists of them by station. */
export interface IHumanHm08Measure {
  readonly [name: string]: number | IHumanHm08Measure;
}
