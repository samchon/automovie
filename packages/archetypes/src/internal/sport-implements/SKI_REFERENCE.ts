import type { AutoMovieArchetypeSki } from "../../models/sport/equipment/AutoMovieArchetypeSki";

/**
 * What a ski measures where its author says nothing, metres, degrees and kilograms.
 *
 * `tip`, `waist`, `tail` and `stance` are LINE Blend's 129-98-120 mm shape,
 * listed once for all four lengths, with the boot 20 mm behind the middle
 * (https://lineskis.com/en-gb/p/blend-skis-ln261774). `linearMass` is that
 * ski's 1840 g at 175 cm, the one length whose weight is listed. The turned-up
 * ends, the camber and the binding are estimated.
 */
export const SKI_REFERENCE: Readonly<
  Record<AutoMovieArchetypeSki.Shape, number>
> = {
  tip: 0.129,
  waist: 0.098,
  tail: 0.12,
  stance: 0.02,
  tipLength: 0.2,
  tipRise: 0.06,
  tailLength: 0.12,
  tailRise: 0.03,
  endWidth: 0.05,
  endThickness: 0.008,
  camber: 0.005,
  contact: 0.04,
  soleLength: 0.305,
  bindingLength: 0.09,
  bindingWidth: 0.07,
  bindingHeight: 0.045,
  heelLift: 50,
  linearMass: 1.84 / 1.75,
};
