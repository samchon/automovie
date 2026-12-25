import type { AutoMovieArchetypeStandingLamp } from "../../models/props/household/AutoMovieArchetypeStandingLamp";

/** The form of each named standing lamp. */
export const STANDING_LAMP_FORMS: Readonly<
  Record<
    AutoMovieArchetypeStandingLamp.Kind,
    Readonly<AutoMovieArchetypeStandingLamp.IForm>
  >
> = {
  tableLamp: { name: "table lamp" },
  floorLamp: { name: "floor lamp" },
};
