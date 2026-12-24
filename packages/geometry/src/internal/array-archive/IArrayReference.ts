/** What stands in the document of an archive where a typed array was. */
export interface IArrayReference {
  /** Name of its type. */
  readonly $array: string;

  /** Its number of elements, where it is packed. Absent, its bytes stand as they are. */
  readonly count?: number;

  /** How many neighbouring numbers belong together, where more than 1 do. */
  readonly stride?: number;

  /** Steps per unit, where the packed numbers count steps. */
  readonly steps?: number;

  /** Whether the packed numbers are directions on the octahedron. */
  readonly directions?: true;
}
