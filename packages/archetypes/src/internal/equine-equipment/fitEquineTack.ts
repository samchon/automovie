import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import { EQUINE_FITTINGS } from "./EQUINE_FITTINGS";

/** Lays the author's own tack sizes over the stock ones. */
export function fitEquineTack(
  own: AutoMovieArchetypeEquine.ITack["fittings"],
): AutoMovieArchetypeEquine.IFittings {
  const stock = EQUINE_FITTINGS;
  return {
    tree: { ...stock.tree, ...own?.tree },
    stirrup: { ...stock.stirrup, ...own?.stirrup },
    reins: { ...stock.reins, ...own?.reins },
    lead: { ...stock.lead, ...own?.lead },
    side: { ...stock.side, ...own?.side },
    surcingle: { ...stock.surcingle, ...own?.surcingle },
    trick: { ...stock.trick, ...own?.trick },
    harness: { ...stock.harness, ...own?.harness },
    pack: { ...stock.pack, ...own?.pack },
  };
}
