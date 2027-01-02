import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeComputerMouse } from "../../../../templates/props/AutoMovieArchetypeComputerMouse";

export const COMPUTER_MOUSE_CHOICES = {
  kind: kindsOf<AutoMovieArchetypeComputerMouse.Kind>({
    mouse: true,
    mousepad: true,
  }),
} as const;
