import type { AutoMovieArchetypeTransitBus } from "../../models/vehicles/land/AutoMovieArchetypeTransitBus";

/**
 * The driver's place of the bus, where its author states no other.
 *
 * `lock` is what turns the body within the maker's 44 ft at its outer front
 * corner. Every other figure is authored, the steering ratio too: no maker's
 * figure was found for it.
 *
 * @reference New Flyer, Xcelsior family brochure, 2021, 40-foot model, "Turning
 *   Radius (Body, with aluminum wheels)",
 *   https://www.newflyer.com/site-content/uploads/sites/2/2021/01/Xcelsior-Family-Brochure_2021.pdf.
 */
export const TRANSIT_BUS_CAB: Readonly<AutoMovieArchetypeTransitBus.ICab> = {
  lock: 43,
  ratio: 20,
  across: 0.78,
  platform: { height: 0.25, width: 0.75 },
  wheel: {
    ahead: 1.75,
    height: 0.72,
    foot: 0.4,
    diameter: 0.5,
    rim: 0.03,
    column: 0.06,
    spoke: 0.024,
  },
  pedals: {
    ahead: 0.15,
    accelerator: 0.2,
    brake: 0.09,
    width: 0.08,
    length: 0.25,
    thickness: 0.012,
    lean: 40,
    travel: 20,
  },
  seat: {
    behind: 0.45,
    height: 0.45,
    width: 0.48,
    depth: 0.45,
    back: 0.6,
    cushion: 0.1,
    backThickness: 0.08,
    pedestal: { width: 0.288, depth: 0.27 },
  },
  seatColor: "#3a4046",
};
