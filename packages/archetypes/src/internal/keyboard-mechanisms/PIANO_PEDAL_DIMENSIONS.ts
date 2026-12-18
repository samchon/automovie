/**
 * Upright damper pedal dimensions in metres. The Yamaha U Series gallery
 * (https://usa.yamaha.com/products/musical_instruments/pianos/upright_pianos/u_series/u-series.html)
 * and TransAcoustic owner's manual
 * (https://data.yamaha.com/files/download/other_assets/4/331094/shta_om_en_YG744A0.pdf)
 * show the right pedal protruding from the lower front of the case. These
 * dimensions approximate that profile and the visible stroke for a coarse
 * animation asset: `travel`, in degrees about the case front, lowers the
 * plate's middle by 12 mm.
 */
export const PIANO_PEDAL_DIMENSIONS = {
  right: 0.09,
  restHeight: 0.067,
  projection: 0.095,
  width: 0.047,
  depth: 0.115,
  thickness: 0.012,
  travel: 7.256747307537,
} as const;
