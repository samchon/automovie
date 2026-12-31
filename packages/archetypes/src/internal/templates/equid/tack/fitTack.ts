import type { AutoMovieArchetypeEquid } from "../../../../templates/animals/AutoMovieArchetypeEquid";
import { TACK_FITTINGS } from "./TACK_FITTINGS";

/** Lays the author's own tack sizes over the stock ones. */
export function fitTack(
  own: AutoMovieArchetypeEquid.ITack["fittings"],
): AutoMovieArchetypeEquid.IFittings {
  const stock = TACK_FITTINGS;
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
