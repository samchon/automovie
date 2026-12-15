/**
 * How a capture draws a subject's build-up stages.
 *
 * Both draw one cell per stage with every part absent at that stage hidden.
 * `color` also shades each present part in the colour of the stage it entered,
 * under the `beauty` and `clay` shades, so a part landing in the wrong stage or
 * poking through an earlier one stands out; `plain` leaves the shading as the
 * pass draws it.
 */
export type AutoMovieCaptureStages = "plain" | "color";
