/**
 * @reference [Wang, O'Brien and Ramamoorthi, Table 1](https://graphics.berkeley.edu/papers/Wang-DDE-2011-08/Wang-DDE-2011-08.pdf#page=7) supplies the six specimen densities in kg/m².
 */
export const FABRIC_SOURCES = {
  density: {
    source:
      "Wang, O'Brien and Ramamoorthi (2011), Table 1, https://graphics.berkeley.edu/papers/Wang-DDE-2011-08/Wang-DDE-2011-08.pdf#page=7",
    ribKnit: "Ivory Rib Knit",
    interlock: "Gray Interlock",
    blackDenim: "11oz Black Denim",
    swimKnit: "White Swim Solid",
    ponteRoma: "Camel Ponte Roma",
    lightweightPolyester: "Tango Red Jet Set",
  },
  thickness: "ESTIMATE",
  warp: "ESTIMATE",
  weft: "ESTIMATE",
  shear: "ESTIMATE",
  bending: "ESTIMATE",
  damping: "ESTIMATE",
  friction: "ESTIMATE",
} as const;
