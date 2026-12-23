/** Where a production keeps what its commands write and read, as absolute paths. */
export interface IProductionLayout {
  /** The folder of one film's videos, transparent layers or draft previews. */
  readonly film: (
    name: string,
    kind: "videos" | "transparent" | "previews",
  ) => string;

  /** The folder of one subject's stills and their record. */
  readonly stills: (name: string) => string;

  /** The folder of review recordings, which holds one folder for each mark. */
  readonly reviews: string;

  /** The acceptance record of one output. */
  readonly candidate: (output: string) => string;

  /** The folder of one kind of data the host makes again when it is absent. */
  readonly cache: (kind: string) => string;

  /** The folder of the frames a render draws before it encodes them. */
  readonly frames: string;

  /** The folder of the receipts of executed checks. */
  readonly receipts: string;

  /** The module that offers the subjects, from the production's root. */
  readonly subjects: string;

  /** The module that lists the check targets, from the production's root. */
  readonly checks: string;
}
