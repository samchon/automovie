import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMovieModelSource, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import type {
  BoatAffordance,
  BoatColored,
  BoatDimension,
  BoatKind,
  IBoatCanoe,
  IBoatForm,
  IBoatLaunch,
  IBoatRowboat,
  IBoatSizes,
} from "./types";

const noted = (source: IAutoMovieModelSource, reads: string): IAutoMovieModelSource =>
  source.type === "web" ? { ...source, reads } : source;

export const BOAT_KINDS: readonly BoatKind[] = ["rowboat", "canoe", "launch"];

export const BOAT_FORMS: Readonly<Record<BoatKind, Readonly<IBoatForm>>> = {
  rowboat: { stern: "transom", rowing: "sculls" },
  canoe: { stern: "sharp", rowing: "paddles" },
  launch: { stern: "transom", rowing: "sweeps" },
};

export const BOAT_COLORS: Readonly<Record<BoatColored, string>> = {
  hull: "#2f5d50",
  wood: "#a07a4a",
  oar: "#c8a774",
  blade: "#d8d8d2",
  oarlock: "#55595f",
};

export const BOAT_SIZES: Readonly<IBoatSizes> = {
  bottom: 0.03,
  floor: { beam: 0.5, length: 0.6, thickness: 0.02 },
  post: 0.04,
  plank: 0.025,
  transom: 0.03,
  seat: 0.03,
  ledge: 0.1,
};

export const BOAT_ROWBOAT: Readonly<IBoatRowboat> = {
  forward: 32 * AutoMovieArchetypeUnits.INCH,
  stern: 0.6,
};

export const BOAT_CANOE: Readonly<IBoatCanoe> = {
  bow: 40 * AutoMovieArchetypeUnits.INCH,
  stern: 50 * AutoMovieArchetypeUnits.INCH,
};

export const BOAT_LAUNCH: Readonly<IBoatLaunch> = {
  thwarts: 5,
  room: 28 * AutoMovieArchetypeUnits.INCH,
  below: 7 * AutoMovieArchetypeUnits.INCH,
};

export const BOAT_UNITS: Readonly<Record<BoatDimension, AutoMovieModelUnit>> = {
  length: "m",
  beam: "m",
  depth: "m",
  draft: "m",
  endHeight: "m",
  seatHeight: "m",
  bladeLength: "m",
  bladeWidth: "m",
  mass: "kg",
  parallel: "m",
  bottomBoard: "m",
  plank: "m",
  post: "m",
  rail: "m",
  floorWidth: "",
  floorLength: "",
  floorBoard: "m",
  thwartDepth: "m",
  seatBoard: "m",
  ledge: "m",
  transomWidth: "",
  transomBoard: "m",
  lock: "m",
  lockStep: "m",
  lockAft: "m",
  oarInboard: "m",
  oarLength: "m",
  loom: "m",
  lockBar: "m",
  lockShank: "m",
  gripDiameter: "m",
  gripLength: "m",
  bladeThickness: "m",
  bladeClear: "m",
  oarSweep: "degrees",
  lockOverSeat: "m",
  forwardThwart: "m",
  sternThwart: "m",
  bowSeatAhead: "m",
  sternSeatAstern: "m",
  thwartRoom: "m",
  thwartBelow: "m",
  thwarts: "",
};

export const BOAT_MODELS = {
  rowboat: {
    thamesSkiff: {
      length: 168 * AutoMovieArchetypeUnits.INCH,
      beam: 50 * AutoMovieArchetypeUnits.INCH,
      depth: 18 * AutoMovieArchetypeUnits.INCH,
      draft: 5 * AutoMovieArchetypeUnits.INCH,
      bladeLength: 0.6,
      bladeWidth: 0.115,
      mass: 85 * AutoMovieArchetypeUnits.POUND,
    },
    whitehallSkiff: {
      length: 186 * AutoMovieArchetypeUnits.INCH,
      beam: 53.5 * AutoMovieArchetypeUnits.INCH,
      depth: 18.5 * AutoMovieArchetypeUnits.INCH,
      draft: 7 * AutoMovieArchetypeUnits.INCH,
      bladeLength: 0.6,
      bladeWidth: 0.115,
      mass: 95 * AutoMovieArchetypeUnits.POUND,
    },
    whitehall17: {
      length: 203 * AutoMovieArchetypeUnits.INCH,
      beam: 54 * AutoMovieArchetypeUnits.INCH,
      depth: 22 * AutoMovieArchetypeUnits.INCH,
      bladeLength: 0.6,
      bladeWidth: 0.115,
      mass: 350 * AutoMovieArchetypeUnits.POUND,
    },
  },
  canoe: {
    prospector16: {
      length: 192 * AutoMovieArchetypeUnits.INCH,
      beam: 36 * AutoMovieArchetypeUnits.INCH,
      depth: 15 * AutoMovieArchetypeUnits.INCH,
      endHeight: 23 * AutoMovieArchetypeUnits.INCH,
      layups: {
        fiberglass: 64 * AutoMovieArchetypeUnits.POUND,
        tuffStuff: 54 * AutoMovieArchetypeUnits.POUND,
        tuffStuffExpedition: 60 * AutoMovieArchetypeUnits.POUND,
        aramidLite: 44 * AutoMovieArchetypeUnits.POUND,
        blueSteel: 47 * AutoMovieArchetypeUnits.POUND,
      },
    },
    discovery169: {
      length: 201 * AutoMovieArchetypeUnits.INCH,
      beam: 37 * AutoMovieArchetypeUnits.INCH,
      depth: 15 * AutoMovieArchetypeUnits.INCH,
      endHeight: 23 * AutoMovieArchetypeUnits.INCH,
      layups: { polyethylene: 91 * AutoMovieArchetypeUnits.POUND },
    },
    spiritII: {
      length: 204 * AutoMovieArchetypeUnits.INCH,
      beam: 35 * AutoMovieArchetypeUnits.INCH,
      depth: 14 * AutoMovieArchetypeUnits.INCH,
      endHeight: 22 * AutoMovieArchetypeUnits.INCH,
      layups: {
        flexCore: 58 * AutoMovieArchetypeUnits.POUND,
        aramidUltraLight: 42 * AutoMovieArchetypeUnits.POUND,
        superLite: 36.5 * AutoMovieArchetypeUnits.POUND,
        intekPolyester: 44 * AutoMovieArchetypeUnits.POUND,
        intekCarbon: 44 * AutoMovieArchetypeUnits.POUND,
      },
    },
    minnesotaII: {
      length: 222 * AutoMovieArchetypeUnits.INCH,
      beam: 33.5 * AutoMovieArchetypeUnits.INCH,
      depth: 13.5 * AutoMovieArchetypeUnits.INCH,
      endHeight: 20.5 * AutoMovieArchetypeUnits.INCH,
      layups: {
        flexCore: 58 * AutoMovieArchetypeUnits.POUND,
        aramidUltraLight: 42 * AutoMovieArchetypeUnits.POUND,
        superLite: 36.5 * AutoMovieArchetypeUnits.POUND,
        intek: 44 * AutoMovieArchetypeUnits.POUND,
        intekCarbon: 42 * AutoMovieArchetypeUnits.POUND,
      },
    },
  },
} as const;

const BLADE_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "Fyne Boat Kits' standard oar, a blade of 600 by 115 mm",
  address: "https://fyneboatkits.co.uk/accessories/oars/oars-standard",
};

export const BOAT_BLADE_BANDS: Readonly<Record<"bladeLength" | "bladeWidth", IAutoMovieModelValue>> = {
  bladeLength: AutoMovieArchetypeDraw.value("m", 0.6, BLADE_SOURCE),
  bladeWidth: AutoMovieArchetypeDraw.value("m", 0.115, BLADE_SOURCE),
};

const LAUNCH_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "A. A. Ackerman, Navy Boats, USNI Proceedings, June 1890",
  address: "https://www.usni.org/magazines/proceedings/1890/june/navy-boats",
  reads: "the Peake boat, Woolwich Dockyard: 30 ft extreme, 8 ft 9 in beam, 3 ft 6 in deep, five thwarts 28 in apart and 7 in below the gunwale, ten oars double-banked, 38 cwt",
};

export const BOAT_BANDS: Readonly<
  Record<BoatKind, Readonly<Partial<Record<BoatDimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
> = {
  rowboat: BOAT_BLADE_BANDS,
  canoe: {
    draft: AutoMovieArchetypeDraw.value("m", 4 * AutoMovieArchetypeUnits.INCH, {
      type: "several",
      sources: [
        { type: "web", title: "Old Town Saranac 160", address: "https://oldtownwatercraft.johnsonoutdoors.com/us/shop/canoes/saranac-160-red", reads: "'Width at 4\" Waterline'" },
        { type: "web", title: "Wenonah Canak", address: "https://wenonah.com/Retired/Canak.aspx" },
      ],
      reads: "the makers' reference waterline, 4 in above the bottom, at which they state a canoe's waterline width; not a measured loaded draft",
    }),
    seatHeight: AutoMovieArchetypeDraw.band("m", 7 * AutoMovieArchetypeUnits.INCH, 9 * AutoMovieArchetypeUnits.INCH, {
      type: "web",
      title: "Clipper Canoes, canoe design",
      address: "https://www.clippercanoes.com/pages/canoe-design",
      reads: "seats 7 to 9 in off the hull bottom",
    }),
  },
  launch: {
    length: AutoMovieArchetypeDraw.value("m", 360 * AutoMovieArchetypeUnits.INCH, LAUNCH_SOURCE),
    beam: AutoMovieArchetypeDraw.value("m", 105 * AutoMovieArchetypeUnits.INCH, LAUNCH_SOURCE),
    depth: AutoMovieArchetypeDraw.value("m", 42 * AutoMovieArchetypeUnits.INCH, LAUNCH_SOURCE),
    draft: AutoMovieArchetypeDraw.value("m", 18 * AutoMovieArchetypeUnits.INCH, {
      type: "web",
      title: "British Military Powerboat Trust, 32 ft naval cutter",
      address: "https://bmpt.org.uk/pnbpt_historic_boats/32-Ft-Naval-Cutter/index.htm",
      reads: "a draft of 18 in, on a boat of the size of the Peake boat, whose own draft is not given",
    }),
    mass: AutoMovieArchetypeDraw.value("kg", 38 * 112 * AutoMovieArchetypeUnits.POUND, noted(LAUNCH_SOURCE, "a hundredweight is 112 lb")),
  },
};

const HALF = AutoMovieArchetypeMeasure.product<BoatDimension>([0.5, AutoMovieArchetypeMeasure.quantity("beam")]);

export const BOAT_LAWS: Readonly<
  Record<IBoatForm["rowing"], Readonly<Partial<Record<BoatDimension, IAutoMovieModelDeclaration.IArithmetic<BoatDimension>>>>>
> = {
  sculls: {
    parallel: AutoMovieArchetypeMeasure.product<BoatDimension>([0.25, AutoMovieArchetypeMeasure.quantity("length")]),
    lockAft: AutoMovieArchetypeMeasure.product<BoatDimension>([0.22, AutoMovieArchetypeMeasure.quantity("beam")]),
    lockOverSeat: AutoMovieArchetypeMeasure.product<BoatDimension>([0.17, AutoMovieArchetypeMeasure.quantity("beam")]),
    oarInboard: AutoMovieArchetypeMeasure.sum<BoatDimension>([HALF, 2 * AutoMovieArchetypeUnits.INCH]),
    oarLength: AutoMovieArchetypeMeasure.product<BoatDimension>([
      AutoMovieArchetypeMeasure.ratio<BoatDimension>(25, 7),
      AutoMovieArchetypeMeasure.quantity("oarInboard"),
    ]),
  },
  paddles: {
    parallel: AutoMovieArchetypeMeasure.product<BoatDimension>([0.25, AutoMovieArchetypeMeasure.quantity("length")]),
  },
  sweeps: {
    parallel: AutoMovieArchetypeMeasure.product<BoatDimension>([0.5, AutoMovieArchetypeMeasure.quantity("length")]),
    oarInboard: AutoMovieArchetypeMeasure.difference<BoatDimension>(HALF, 0.06),
    oarLength: AutoMovieArchetypeMeasure.product<BoatDimension>([
      AutoMovieArchetypeMeasure.ratio<BoatDimension>(25, 7),
      AutoMovieArchetypeMeasure.quantity("oarInboard"),
    ]),
  },
};

const HULL_REF: Readonly<Partial<Record<BoatDimension, number>>> = {
  bottomBoard: BOAT_SIZES.bottom,
  plank: BOAT_SIZES.plank,
  post: BOAT_SIZES.post,
  rail: 0.04,
  floorWidth: BOAT_SIZES.floor.beam,
  floorLength: BOAT_SIZES.floor.length,
  floorBoard: BOAT_SIZES.floor.thickness,
  thwartDepth: 0.23,
  seatBoard: BOAT_SIZES.seat,
  ledge: BOAT_SIZES.ledge,
};

const TRANSOM_REF: Readonly<Partial<Record<BoatDimension, number>>> = {
  transomWidth: 0.6,
  transomBoard: BOAT_SIZES.transom,
};

const OAR_REF: Readonly<Partial<Record<BoatDimension, number>>> = {
  lock: 0.06,
  loom: 0.044,
  lockBar: 0.008,
  lockShank: 0.012,
  gripDiameter: 1.25 * AutoMovieArchetypeUnits.INCH,
  gripLength: 0.12,
  bladeThickness: 0.012,
  bladeClear: 0.1,
  oarSweep: 70,
};

const ROWING_REF: Readonly<Record<IBoatForm["rowing"], Readonly<Partial<Record<BoatDimension, number>>>>> = {
  sculls: { ...OAR_REF, lockStep: 0.05, forwardThwart: BOAT_ROWBOAT.forward, sternThwart: BOAT_ROWBOAT.stern },
  sweeps: { ...OAR_REF, lockStep: 0, lockAft: 0.3, bladeLength: 0.75, bladeWidth: 0.14, thwarts: BOAT_LAUNCH.thwarts, thwartRoom: BOAT_LAUNCH.room, thwartBelow: BOAT_LAUNCH.below },
  paddles: { bowSeatAhead: BOAT_CANOE.bow, sternSeatAstern: BOAT_CANOE.stern },
};

export function referBoat({ stern, rowing }: IBoatForm): Readonly<Partial<Record<BoatDimension, number>>> {
  return {
    ...HULL_REF,
    ...(stern === "transom" ? TRANSOM_REF : {}),
    ...ROWING_REF[rowing],
  };
}

export const BOAT_REFERENCE: Readonly<Record<BoatKind, Readonly<Partial<Record<BoatDimension, number>>>>> = {
  rowboat: referBoat(BOAT_FORMS.rowboat),
  canoe: referBoat(BOAT_FORMS.canoe),
  launch: referBoat(BOAT_FORMS.launch),
};

export const BOAT_AFFORDANCES: readonly BoatAffordance[] = [
  "thwart0",
  "thwart1",
  "thwart2",
  "thwart3",
  "thwart4",
  "thwart5",
  "thwart6",
  "thwart7",
  "sternSeat",
  "inside",
  "gunwale",
  "bow",
  "stern",
  ...(["", 0, 1, 2, 3, 4, 5, 6, 7] as const).flatMap((bench) =>
    (["Oarlock", "Oar", "Feather", "Grip", "Tip"] as const).flatMap((part) =>
      (["left", "right"] as const).map((side) => `${side}${part}${bench}` as const),
    ),
  ),
];

export const BOAT_LAYUPS = {
  prospector16: "tuffStuffExpedition",
  discovery169: "polyethylene",
  spiritII: "superLite",
  minnesotaII: "superLite",
} as const satisfies { [K in keyof typeof BOAT_MODELS.canoe]: keyof (typeof BOAT_MODELS.canoe)[K]["layups"] };
