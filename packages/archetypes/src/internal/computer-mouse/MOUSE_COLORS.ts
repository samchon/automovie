import type { AutoMovieArchetypeComputerMouse } from "../../models/props/instrument/AutoMovieArchetypeComputerMouse";

/** Authored colors of a mouse and its pad; none was matched to a product. */
export const MOUSE_COLORS: Readonly<
  Record<AutoMovieArchetypeComputerMouse.Colored, string>
> = {
  pad: "#25282d",
  body: "#2c2f33",
  button: "#44484f",
  wheel: "#8a8f96",
};
