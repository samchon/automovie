/** A thing of an environment with what bears it. */
export interface IBorneThing {
  /** Its own mass, kilograms. 0 where none is stated. */
  readonly mass: number;

  /** Area of its extent seen from above, square metres. */
  readonly area: number;

  /** All that it rests on or hangs from. */
  readonly bearers: readonly IBorneThing.IBearer[];
}
export namespace IBorneThing {
  /** One support of a thing. */
  export interface IBearer {
    /** Id of the support, the same for all that lies on it. */
    readonly id: string;

    /** Thing to which the support belongs, or `null` where it belongs to a place. */
    readonly host: string | null;

    /** Where the author states that the thing lies there. */
    readonly at: readonly (string | number)[];

    /** Greatest weight it bears in all, newtons, or `null` where none is stated. */
    readonly most: number | null;

    /** Greatest weight it bears on a square metre, newtons, or `null` where none is stated. */
    readonly pressure: number | null;
  }
}
