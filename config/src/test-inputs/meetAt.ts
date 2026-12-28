import type { TurnBy } from "./TurnBy.ts";
import { facingInto } from "./facingInto.ts";

/** Place two frames facing each other for the requested interval. */
export function meetAt<const During, const Frame, const Site, const Options extends object = object>(
  turnBy: TurnBy,
  id: string,
  during: During,
  a: Frame,
  site: Site,
  rest?: Options,
) {
  return {
    type: "relation" as const, id, during, a, b: facingInto(turnBy, site), meet: "frames" as const, ...rest,
  };
}
