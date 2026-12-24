/**
 * Linear RGB a full mark multiplies the skin's own albedo by.
 *
 * Each ratio divides a mark colour of UMA's `VeinsSubdermal` generator
 * (`OverlayPainter/Plugins/AAAOrganicGeneratorPlugins.cs` at
 * `ec4f46de402122ff0f99d7c590dcf7082ccda016`, MIT License, Copyright (c) 2013
 * Fernando Ribeiro) by the skin colour it is drawn on, sRGB (0.58, 0.31, 0.22),
 * after decoding both. Multiplying keeps a mark darker than its own skin on any
 * tone.
 *
 * - `inflamed`: redness, sRGB (0.72, 0.19, 0.16). UMA's colour is also brighter
 *   in red than its skin. Added blood can only absorb, so the ratio is divided
 *   by its red channel and red stays the skin's own.
 *
 * Unverified: no measured reflectance of an inflamed spot was found.
 */
export const HUMAN_SKIN_MARK_COLOR: Readonly<
  Record<"inflamed", readonly [number, number, number]>
> = {
  inflamed: [1, 0.2381, 0.3434],
};
