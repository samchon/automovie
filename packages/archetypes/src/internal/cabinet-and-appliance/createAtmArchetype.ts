import type { AutoMovieArchetypeAtm } from "../../architecture/AutoMovieArchetypeAtm";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { IServiceCabinetCabinet } from "./IServiceCabinetCabinet";
import { atmFascia } from "./atmFascia";
import { beginServiceCabinet } from "./beginServiceCabinet";
import { facesServiceCabinet } from "./facesServiceCabinet";

/**
 * A cash machine with a shelf, keypad button, card, cash and receipt sockets
 * and an exposed touchscreen.
 */
export function createAtmArchetype(
  params: AutoMovieArchetypeAtm.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeAtm.Affordance,
  AutoMovieArchetypeAtm.Dimension
> {
  const cabinet: IServiceCabinetCabinet<AutoMovieArchetypeAtm.Affordance> =
    beginServiceCabinet("atm", "cash machine", "#b3202a", params, seed);
  atmFascia(cabinet.builder, cabinet.width, cabinet.depth);
  facesServiceCabinet(cabinet);
  return cabinet.builder.build(cabinet.mass);
}
