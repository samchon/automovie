import type {
  IAutoMovieHelperBone,
  IAutoMovieHelperFloor,
  IAutoMovieSkeleton,
  IAutoMovieSkinFloor,
} from "@automovie/interface";

/**
 * State a floor of a skin by the links and the coordinates of its rig.
 *
 * What the chain reaches over the floor goes with the bone that carries the one of the floor, as
 * the skull carries the palate over the jaw.
 */
export function stateSkinFloor(
  { chain, points, ceiling, ...plane }: IAutoMovieHelperFloor,
  { bones, helpers = [] }: Pick<IAutoMovieSkeleton, "bones" | "helpers">,
): IAutoMovieSkinFloor {
  const parentOf = (name: string): string | null =>
    helpers.find(({ bone }: IAutoMovieHelperBone) => bone === name)?.parent ?? null;
  let carrier: string = chain[0]!.bone;
  for (let up = parentOf(carrier); up !== null; up = parentOf(carrier)) carrier = up;
  const link: string | null = bones.find(({ bone }) => bone === carrier)?.parent ?? null;
  return {
    ...plane,
    ...(ceiling && link !== null && { ceiling: { ...ceiling, link } }),
    chain: chain.map(({ bone, clearance }) => ({
      coordinate: { of: bone, axis: "flexion" },
      clearance,
    })),
    points: points.map(({ position, joints, weights }) => ({ position, links: joints, weights })),
  };
}
