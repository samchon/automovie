import type { AutoMovieArchetypeGamepad } from "../../models/props/instrument/AutoMovieArchetypeGamepad";

/** Authored colors of a controller; none was matched to a product. */
export const GAMEPAD_COLORS: Readonly<
  Record<AutoMovieArchetypeGamepad.Colored, string>
> = {
  body: "#2b2d31",
  handle: "#25272b",
  ring: "#33363c",
  stick: "#15161a",
  cap: "#44474e",
  hub: "#111216",
  arm: "#1b1c21",
  button: "#b8433d",
  trigger: "#55595f",
};
