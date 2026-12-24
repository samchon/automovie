import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
} from "@automovie/interface";

/**
 * A place on the performer's own skin, beside a named region and along its surface.
 *
 * Its +Y leaves the skin and its +Z goes up the skin, or toward the nape on the crown,
 * whose skin has no upward way. Bring a hand surface to it with the contact alignment.
 *
 * The distances lie on the plane that touches the skin at the region, so a far place
 * leaves a round skin. State distances that are small beside its roundness.
 *
 * @param region The region the place is stated from.
 * @param offset The distances from the region; none when absent.
 * @returns The place, which moves with the skin.
 * @todo Waits for a contact whose path is stated on a surface between two of its
 *   places. Then that path replaces the two offsets on the tangent plane.
 */
export function skinPlace(
  region: AutoMovieHumanoidRegion,
  offset: skinPlace.IOffset = {},
): IAutoMovieMotionFrameTargetProportional {
  const skin: IAutoMovieMotionFrameTarget = { type: "site", site: region };
  const { left, up } = offset;
  return {
    type: "proportional",
    of: {
      type: "aimed",
      at: skin,
      toward: {
        type: "offset",
        of: skin,
        transform: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      // The head's own up, or its back where the skin itself faces up.
      roll: {
        type: "proportional",
        of: { type: "link", link: "head" },
        axes: "heading",
        ...(region === "crown" ? { yaw: 180 } : { pitch: -90 }),
      },
    },
    axes: "of",
    ...(left === undefined ? {} : { x: left }),
    ...(up === undefined ? {} : { z: up }),
  };
}

/** Companion types of {@link skinPlace}. */
export namespace skinPlace {
  /** Distances along the skin from a region, as someone who faces that skin sees them. */
  export interface IOffset {
    /** Toward the left of someone who faces the skin; none when absent. */
    readonly left?: IAutoMovieMotionFrameTargetProportional.ILength;

    /** Up the skin; none when absent. */
    readonly up?: IAutoMovieMotionFrameTargetProportional.ILength;
  }
}
