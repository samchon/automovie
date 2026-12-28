import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMovieSweepSectionSuperellipse,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeInstrumentAccessory } from "../../models/music/AutoMovieArchetypeInstrumentAccessory";
import { MEASURE } from "../authored-measures/MEASURE";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";

type Measure = IObjectPart.Measure;

const { plus, times, sine, cosine } = MEASURE;

/** Soft leather, kg/m³. With this density the reference strap has its reference mass. */
const LEATHER = { matter: "leather", kgPerM3: 710 } as const;

/** Bearings along the arch from heel (+X) over the shoulder (+Y) to tail (-X), degrees. */
const ARCH_BEARINGS = [0, 45, 90, 135, 180] as const;

const EDGE_EXPONENTS = {
  upperRight: 4,
  upperLeft: 4,
  lowerLeft: 4,
  lowerRight: 4,
} as const;

const PAD_EXPONENTS = {
  upperRight: 3,
  upperLeft: 3,
  lowerLeft: 3,
  lowerRight: 3,
} as const;

/** A flat band arched over the shoulder in the XY plane, its two ends level at the origin's height. */
export function declareGuitarStrapPart(
  params: AutoMovieArchetypeInstrumentAccessory.IPartParams<"guitarStrap">,
  reference: (typeof AutoMovieArchetypeInstrumentAccessory.REFERENCE)["guitarStrap"],
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const { drop, width, thickness } = size;
  const middle: Measure = times(0.5, thickness);
  const halfWidth: Measure = times(0.5, width);
  const across: Measure = plus(times(0.5, size.span), middle);
  const up: Measure = plus(drop, middle);
  const section = (
    widthShare: number,
    thicknessShare: number,
    exponents: typeof EDGE_EXPONENTS | typeof PAD_EXPONENTS,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieSweepSectionSuperellipse, string> => {
    const halfW: Measure = times(widthShare, halfWidth);
    const halfT: Measure = times(thicknessShare, middle);
    return {
      type: "superellipse",
      right: halfW,
      left: halfW,
      up: halfT,
      down: halfT,
      exponents,
    };
  };
  const endTab = section(0.78, 1.25, EDGE_EXPONENTS);
  const tabShoulder = section(0.92, 1.25, EDGE_EXPONENTS);
  const mainBand = section(1, 1, EDGE_EXPONENTS);
  const shoulderPad = section(1, 1.35, PAD_EXPONENTS);
  /** An end hangs down, for the button of the guitar on that side. */
  const end = (side: 1 | -1): IObjectPart.ISite => ({
    at: [times(side, across), 0, 0],
    turn: OBJECT_TURNS.X_TO_POS_Z_DOWN,
    surface: { type: "rectangle", width, depth: thickness },
    matter: "leather",
  });
  return declareObjectPart({
    kg,
    pieces: {
      band: {
        ...LEATHER,
        shape: {
          type: "path",
          section: { width, thickness, across: { x: 0, y: 0, z: 1 } },
          points: [{ center: { x: 0, y: 0 }, radii: { x: across, y: up }, from: 0, to: 180 }],
        },
        drawing: Sketch.sweep<string>({
          spine: {
            points: ARCH_BEARINGS.map((deg) => ({
              x: times(across, cosine(deg)),
              y: times(up, sine(deg)),
              z: 0,
            })),
            normal: { x: 0, y: 0, z: 1 },
            tangents: {
              start: { x: 0, y: 1, z: 0 },
              end: { x: 0, y: -1, z: 0 },
            },
          },
          walls: "smooth",
          stations: [
            { at: 0, section: endTab },
            { at: 0.08, section: tabShoulder },
            { at: 0.14, section: mainBand },
            { at: 0.5, section: shoulderPad },
            { at: 0.86, section: mainBand },
            { at: 0.92, section: tabShoulder },
            { at: 1, section: endTab },
          ],
        }),
      },
    },
    rig: { symmetries: sidesAlike([["tailEnd", "heelEnd"]]) },
    sites: {
      // The underside of the highest place lies on the shoulder.
      shoulder: {
        at: [0, drop, 0],
        turn: OBJECT_TURNS.X_TO_POS_Z_DOWN,
        surface: { type: "rectangle", width, depth: width },
        matter: "leather",
      },
      tailEnd: end(-1),
      heelEnd: end(1),
    },
  });
}
