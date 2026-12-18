/** The names one copy of a repeat gives what it holds. */
export interface IModelCopy {
  /** Ids of the parts repeated together. */
  readonly parts: ReadonlySet<string>;

  /** Ids of the joints and sites repeated with them. */
  readonly contacts: ReadonlySet<string>;

  /** What the names of its joints and sites end in. */
  readonly ending: string;

  /** What its parts' names end in. */
  readonly suffix: string;

  /** The names of the copy after it, or `null` on a course that ends. */
  readonly next: Pick<IModelCopy, "ending" | "suffix"> | null;

  /** The contact that stands at the copy's place on the course. */
  readonly frame: string;

  /** The contact after it on the course, or `null` where there is none. */
  readonly after: string | null;

  /** The contact the course starts from. */
  readonly base: string;

  /** The copy's place among all of them, from 0. */
  readonly place: number;

  /** How many copies there are. */
  readonly count: number;
}
