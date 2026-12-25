import type { AutoMovieArchetypeIceSkate } from "../../models/sport/equipment/AutoMovieArchetypeIceSkate";

/**
 * What a hockey skate measures where its author says nothing, metres and degrees.
 *
 * `foot` and `blade` are the men's size 6 of CCM's 2016 size guide
 * (https://www.iceglace.com/catalogues/Catalogue_ICE_CCM_2016.pdf). The rest is
 * estimated.
 */
export const ICE_SKATE_REFERENCE: Readonly<
  Record<AutoMovieArchetypeIceSkate.Shape, number>
> = {
  foot: 0.252,
  blade: 0.263,
  wall: 0.006,
  quarter: 0.055,
  cuffLength: 0.13,
  cuffWidth: 0.085,
  toe: 0.08,
  flex: 15,
  holderLength: 0.053,
  holderWidth: 0.033,
  holderSpacing: 0.088,
  hollow: 0.0127,
  rocker: 2.75,
};
