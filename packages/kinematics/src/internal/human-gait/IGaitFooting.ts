import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** What the declared bearings state about both feet at one instant. */
export type IGaitFooting = Readonly<Record<AutoMovieHumanSide, {
  bears: boolean;

  /** The sole's frame, or `null` for a foot in the air or placed by the pose. */
  place: IAutoMovieRigidTransform | null;
}>>;
