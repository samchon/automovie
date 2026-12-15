import { AutoMovieArchetypeCargoPod } from "../../props/container/AutoMovieArchetypeCargoPod";
import { AutoMovieArchetypeMoldedCrate } from "../../props/container/AutoMovieArchetypeMoldedCrate";
import { AutoMovieArchetypePlankCoffer } from "../../props/container/AutoMovieArchetypePlankCoffer";
import { AutoMovieArchetypeScenicBasket } from "../../props/container/AutoMovieArchetypeScenicBasket";

/*
 * Silhouettes, sizing and placement vocabulary for
 * createScenicContainer.
 */
/**
 * Each saved selector's named producer.
 */
export interface ICreateScenicContainerProducers {
  /**
   * The named producer for the saved `coilBasket` selector.
   */
  coilBasket: typeof AutoMovieArchetypeScenicBasket.create;

  /**
   * The named producer for the saved `woodenFishBasket` selector.
   */
  woodenFishBasket: typeof AutoMovieArchetypeScenicBasket.create;

  /**
   * The named producer for the saved `plankCoffer` selector.
   */
  plankCoffer: typeof AutoMovieArchetypePlankCoffer.create;

  /**
   * The named producer for the saved `moldedCrate` selector.
   */
  moldedCrate: typeof AutoMovieArchetypeMoldedCrate.create;

  /**
   * The named producer for the saved `cargoPod` selector.
   */
  cargoPod: typeof AutoMovieArchetypeCargoPod.create;
}
