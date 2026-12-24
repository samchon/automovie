/**
 * Facial wrinkle zones by index. Zero is no zone.
 *
 * @reference UMA at ec4f46de402122ff0f99d7c590dcf7082ccda016 (MIT),
 *   Core/Editor/Scripts/Wrinkles/UMAWrinkleProceduralGenerator.cs: the
 *   zones; https://github.com/umasteeringgroup/UMA
 */
export const HUMAN_WRINKLE_ZONE = {
  foreheadRight: 1,
  foreheadLeft: 2,
  glabella: 3,
  noseRoot: 4,
  bunnyLines: 5,
  crowsFeetRight: 6,
  crowsFeetLeft: 7,
  nasolabialRight: 8,
  nasolabialLeft: 9,
  mouthCornerRight: 10,
  mouthCornerLeft: 11,
  lipLines: 12,
  chin: 13,
} as const;
