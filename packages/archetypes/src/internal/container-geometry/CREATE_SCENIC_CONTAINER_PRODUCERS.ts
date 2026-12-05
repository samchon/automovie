import { AutoMovieArchetypeCargoPod } from "../../props/AutoMovieArchetypeCargoPod";
import { AutoMovieArchetypeMoldedCrate } from "../../props/AutoMovieArchetypeMoldedCrate";
import { AutoMovieArchetypePlankCoffer } from "../../props/AutoMovieArchetypePlankCoffer";
import { AutoMovieArchetypeScenicBasket } from "../../props/AutoMovieArchetypeScenicBasket";

import type { ICreateScenicContainerProducers } from "./ICreateScenicContainerProducers";

/**
 * The named producer for each saved selector, resolved on demand. A saved
 * cargo pod keeps its surface-only contacts, so its entry names the producer
 * the gallery opens.
 */
export const CREATE_SCENIC_CONTAINER_PRODUCERS: Readonly<ICreateScenicContainerProducers> = {
  get coilBasket(): typeof AutoMovieArchetypeScenicBasket.create {
    return AutoMovieArchetypeScenicBasket.create;
  },
  get woodenFishBasket(): typeof AutoMovieArchetypeScenicBasket.create {
    return AutoMovieArchetypeScenicBasket.create;
  },
  get plankCoffer(): typeof AutoMovieArchetypePlankCoffer.create {
    return AutoMovieArchetypePlankCoffer.create;
  },
  get moldedCrate(): typeof AutoMovieArchetypeMoldedCrate.create {
    return AutoMovieArchetypeMoldedCrate.create;
  },
  get cargoPod(): typeof AutoMovieArchetypeCargoPod.create {
    return AutoMovieArchetypeCargoPod.create;
  },
};
