import type {
  IAutoMovieModelFriction,
  IAutoMovieModelSubstance,
} from "@automovie/interface";

/** Dry coefficients from OpenStax University Physics Volume 1, Table 6.1. */
const TABLE = "https://openstax.org/books/university-physics-volume-1/pages/6-2-friction";
const dry = (
  against: string,
  still: number,
  kinetic: number,
): IAutoMovieModelFriction =>
  ({ against, static: still, kinetic, source: TABLE });

const material = (
  id: string, acoustic: IAutoMovieModelSubstance["acoustic"], friction?: readonly IAutoMovieModelFriction[],
): [string, IAutoMovieModelSubstance] =>
  [
    id,
    {
      id,
      acoustic,
      ...(friction === undefined ? {} : { friction }),
    },
  ];

const substance = (
  youngsModulus: number, density: number, lossFactor: number, contactSeconds: number,
): IAutoMovieModelSubstance["acoustic"] => ({
  type: "substance",
  youngsModulus,
  density,
  lossFactor,
  contactSeconds,
});

/**
 * Ice without sliding between its grains, at the usual density of ice at 0 °C. No measured
 * damping was found, so its loss factor and contact are chosen, those of stone.
 *
 * @reference [Elvin 1996](https://dspace.mit.edu/handle/1721.1/42575): modulus of ice of many grains, 9.58 GPa
 */
const ICE = substance(9.58e9, 917, 0.005, 0.0003);

/**
 * A quasi-isotropic laminate of carbon fibre and epoxy. Its loss factor is chosen, ten times
 * that of metal, the lower end of what the review states. Its contact is chosen, that of
 * stone, which is as stiff.
 *
 * @reference [Montalvão 2013](https://www.sciencedirect.com/science/article/abs/pii/S026382231200551X): modulus, 49.4 GPa
 * @reference [Quasi-isotropic carbon laminate](https://www.scribd.com/document/76975806/Carbon-Fiber-Quasi-Isotropic-Laminate): density, 1550 kg/m³
 * @reference [Damping of laminates](https://pmc.ncbi.nlm.nih.gov/articles/PMC8779907): one to two orders above metals
 */
const COMPOSITE = substance(49.4e9, 1550, 0.01, 0.0003);

/**
 * The wall of a horse's hoof in the air of a room. Its loss factor is that at 10 Hz, the
 * highest frequency measured. Its contact is chosen: that of plastic, longer by the power
 * of 0.4 of the moduli in the contact of two spheres by Hertz.
 *
 * @reference [Bonney 2024](https://par.nsf.gov/biblio/10537688): modulus, 400 MPa, and loss tangent, 0.04 to 0.01
 * @reference [Keratin](https://meyersgroup.ucsd.edu/papers/journals/Meyers%20354.pdf): density, 1300 kg/m³
 */
const HOOF = substance(4e8, 1300, 0.01, 0.002);

/**
 * Paper as loudspeakers have it. Its contact is chosen, that of wood.
 *
 * @reference [US 7,280,668](https://patents.justia.com/patent/7280668): modulus, density and internal loss of paper
 */
const PAPER = substance(4e9, 400, 0.06, 0.001);

/**
 * The common materials by identifier. Each states what is known of it: a friction pair of
 * the table once, on one of its two materials, and what it sounds as when struck, a named
 * class or the constants of its substance.
 *
 * For five of them no measured set of constants was found, so the class of the nearest
 * related material is chosen: `asphalt` is `stone`, of which it is mostly made; `food`,
 * `leather` and `sole` are `soft`, as flesh, skin and rubber are; `wax`, a hydrocarbon
 * like polyethylene, is `plastic`.
 */
export const COMMON_MATERIALS: Readonly<Record<string, IAutoMovieModelSubstance>> = Object.fromEntries(
  [
    material("rubber", "soft", [dry("concrete", 1, 0.7)]),
    material("wood", "wood", [dry("wood", 0.5, 0.3)]),
    material("steel", "metal", [
      dry("steel", 0.6, 0.3),
      dry("teflon", 0.04, 0.04),
      dry("ice", 0.04, 0.02),
    ]),
    material("ice", ICE, [dry("ice", 0.1, 0.03)]),
    material("glass", "glass"),
    material("plastic", "plastic"),
    material("teflon", "plastic"),
    material("foam", "soft"),
    material("fabric", "soft"),
    material("felt", "soft"),
    material("skin", "soft"),
    material("iron", "metal"),
    material("lead", "metal"),
    material("aluminium", "metal"),
    material("stone", "stone"),
    material("ceramic", "stone"),
    material("concrete", "stone"),
    material("brick", "stone"),
    material("asphalt", "stone"),
    material("composite", COMPOSITE),
    material("food", "soft"),
    material("hoof", HOOF),
    material("leather", "soft"),
    material("paper", PAPER),
    material("sole", "soft"),
    material("wax", "plastic"),
  ],
);
