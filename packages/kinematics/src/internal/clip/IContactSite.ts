import type {
  IAutoMoviePlantChain,
  IAutoMovieResolvedBones,
  IAutoMovieRetargetSiteContact,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One declared contact bound to the target's limb and sockets. */
export interface IContactSite {
  /** Its index in the declaration. */
  index: number;

  /** The declaration. */
  contact: IAutoMovieRetargetSiteContact;

  /** The limb that carries it. */
  chain: IAutoMoviePlantChain;

  /** Last second of the contact on the clip. */
  end: number;

  /** Whether it rests on the support's surface, as a sole does. */
  sole: boolean;

  /** Reads the touching point in the world. */
  point: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3;

  /** Reads the same foot's given sole points, the touching one included. */
  soles: ((bones: IAutoMovieResolvedBones) => IAutoMovieVector3)[];
}
