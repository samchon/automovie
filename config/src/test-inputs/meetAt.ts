import type { TurnBy } from "./TurnBy.ts";
import { facingInto } from "./facingInto.ts";

/** Place two frames facing each other for the requested interval. */
export function meetAt<
  const During, const Frame, const Site,
  const Hold = never, const Begin = never, const End = never, const Lead = never,
>(
  turnBy: TurnBy,
  id: string,
  during: During,
  a: Frame,
  site: Site,
  rest: { hold?: Hold; begin?: Begin; end?: End; lead?: Lead } = {},
) {
  return {
    type: "relation" as const, id, during, a, b: facingInto(turnBy, site), meet: "frames" as const, ...rest,
  };
}
