import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelCoupling,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { CartName } from "./CartName";

/** Something that a carrier is built of, with what it asks of the carrier's sizes. */
export interface ICartOutfit {
  /** What is fixed to the carrier's body. */
  readonly solids?: Readonly<Record<string, IPartSolid>>;
  readonly sites?: Readonly<Record<string, IPartContact>>;

  /** What moves on it. */
  readonly members?: Readonly<Record<string, IPartMember>>;
  readonly couplings?: readonly IAutoMovieModelCoupling[];
  readonly opposed?: readonly string[];
  readonly pairs?: readonly (readonly [string, string])[];

  /** The sizes that follow from others. */
  readonly laws?: NonNullable<IAutoMovieModelDraw<CartName>["laws"]>;
  readonly constraints?: readonly IAutoMovieModelConstraint<CartName>[];
}
