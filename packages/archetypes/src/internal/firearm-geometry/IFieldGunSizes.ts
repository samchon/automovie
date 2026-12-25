import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";

/** The dimensions of a field gun that its parts are made to, metres. */
export type IFieldGunSizes = Readonly<
  Record<
    Extract<
      AutoMovieArchetypeCannon.Dimension,
      "length" | "bore" | "trunnionHeight" | "wheelDiameter" | "track"
    >,
    number
  >
>;
