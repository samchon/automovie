import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Frame = IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

export type SeatbeltTongueColored = "plate" | "grip";
export type SeatbeltTonguePlateDimension = "slotRib" | "windowWidth" | "windowHeight" | "windowRib";
export type SeatbeltTongueStatedDimension =
  | "width" | "thickness" | "slotWidth" | "slotHeight"
  | "bladeWidth" | "bladeLength" | "gripHeight" | "gripThickness" | "mass";
export type SeatbeltTongueDimension = SeatbeltTongueStatedDimension | SeatbeltTonguePlateDimension;

export const SEATBELT_TONGUE_COLORS: Readonly<Record<SeatbeltTongueColored, string>> = {
  plate: "#c9ccd1",
  grip: "#22262b",
};

export const SEATBELT_TONGUE_UNITS: Readonly<Record<SeatbeltTongueDimension, AutoMovieModelUnit>> = {
  width: "m",
  thickness: "m",
  slotWidth: "m",
  slotHeight: "m",
  slotRib: "m",
  bladeWidth: "m",
  bladeLength: "m",
  windowWidth: "m",
  windowHeight: "m",
  windowRib: "m",
  gripHeight: "m",
  gripThickness: "m",
  mass: "kg",
};

export const SEATBELT_TONGUE_REFERENCE: Readonly<Record<SeatbeltTongueDimension, number>> = {
  width: 0.06,
  thickness: 0.0025,
  slotWidth: 0.048,
  slotHeight: 0.006,
  slotRib: 0.004,
  bladeWidth: 0.022,
  bladeLength: 0.02,
  windowWidth: 0.012,
  windowHeight: 0.008,
  windowRib: 0.005,
  gripHeight: 0.022,
  gripThickness: 0.012,
  mass: 0.05,
};

export interface ISeatbeltTonguePartInput
  extends Readonly<Partial<Record<SeatbeltTongueDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
  readonly colors?: Readonly<Partial<Record<SeatbeltTongueColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}

const sum = (...terms: readonly E[]): E =>
  terms.length === 0 ? 0 : terms.length === 1 ? terms[0]! : AutoMovieArchetypeMeasure.sum([terms[0]!, terms[1]!, ...terms.slice(2)]);
const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
const prod = (...factors: readonly E[]): E =>
  factors.length === 0 ? 1 : factors.length === 1 ? factors[0]! : AutoMovieArchetypeMeasure.product([factors[0]!, factors[1]!, ...factors.slice(2)]);
const half = (v: E): E => prod(0.5, v);
const neg = (v: E): E => prod(-1, v);

const idFrame = (xyz: readonly [E, E, E] = [0, 0, 0]): Frame => AutoMovieArchetypeLocalFrame.turns(xyz, []);
const port = (frame: Frame, accepts: IAutoMoviePartPort["accepts"] = "both"): IAutoMoviePartPort =>
  AutoMovieArchetypeLocalFrame.port(frame, accepts);

/**
 * Declare a steel seatbelt tongue plate in the X-Y plane with its blade down from the origin,
 * a webbing slot above, a catch window in the blade and a moulded grip around the plate.
 */
export function declareSeatbeltTonguePart(params: ISeatbeltTonguePartInput = {}): IAutoMoviePartAssembly {
  const { colors: colorOverrides, drawings, ...stated } = params;
  const colors: Readonly<Record<SeatbeltTongueColored, string>> = { ...SEATBELT_TONGUE_COLORS, ...colorOverrides };
  const s = (name: SeatbeltTongueDimension): E => stated[name] ?? SEATBELT_TONGUE_REFERENCE[name];

  const width = s("width");
  const thickness = s("thickness");
  const slotWidth = s("slotWidth");
  const slotHeight = s("slotHeight");
  const slotRib = s("slotRib");
  const bladeWidth = s("bladeWidth");
  const bladeLength = s("bladeLength");
  const windowWidth = s("windowWidth");
  const windowHeight = s("windowHeight");
  const windowRib = s("windowRib");
  const gripHeight = s("gripHeight");
  const gripThickness = s("gripThickness");
  const mass = s("mass");

  const slot = sum(gripHeight, slotRib);
  const top = sum(slot, slotHeight, slotRib);
  const window = diff(windowRib, bladeLength);
  const head = half(width);
  const blade = half(bladeWidth);
  const corner = (x: E, y: E) => ({ x, y });
  const opening = (across: E, low: E, high: E) => [
    corner(prod(-0.5, across), low),
    corner(half(across), low),
    corner(half(across), high),
    corner(prod(-0.5, across), high),
  ];

  const mouth: readonly [E, E, E] = [0, sum(slot, half(slotHeight)), 0];
  const away = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [0, 0, 1]);
  const mouthFrame = AutoMovieArchetypeLocalFrame.facing(mouth, [0, 0, 1], [0, 1, 0]);
  const gripFrame = AutoMovieArchetypeLocalFrame.facing([0, half(gripHeight), 0], [0, 0, 1], [0, 1, 0]);

  const plateLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...AutoMovieArchetypeMatter.shared("steel"),
      color: colors.plate,
      weight: { type: "allocated", share: 5 },
      shape: {
        type: "extrusion",
        outer: [
          corner(neg(blade), neg(bladeLength)),
          corner(blade, neg(bladeLength)),
          corner(blade, 0),
          corner(head, 0),
          corner(head, top),
          corner(neg(head), top),
          corner(neg(head), 0),
          corner(neg(blade), 0),
        ],
        holes: [
          opening(slotWidth, slot, sum(slot, slotHeight)),
          opening(windowWidth, window, sum(window, windowHeight)),
        ],
        depth: thickness,
      },
    },
    ports: { base: port(idFrame()) },
    ...(drawings?.["body-plate"] === undefined ? {} : { drawing: drawings["body-plate"] }),
  });

  const gripLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...AutoMovieArchetypeMatter.shared("abs"),
      color: colors.grip,
      weight: { type: "allocated", share: 2 },
      shape: { type: "box", width, height: gripHeight, depth: gripThickness },
    },
    ports: { base: port(idFrame()) },
    ...(drawings?.["body-grip"] === undefined ? {} : { drawing: drawings["body-grip"] }),
  });

  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: port(idFrame(), "both"),
    tip: port(away, "both"),
    mouth: port(mouthFrame, "both"),
    gripMount: port(idFrame([0, half(gripHeight), 0]), "support"),
  };
  const bodySites: Record<string, Site> = {
    tip: AutoMovieArchetypeContact.point({ frame: away }),
    mouth: AutoMovieArchetypeContact.point({ frame: mouthFrame }),
    grip: AutoMovieArchetypeContact.ledge({ frame: gripFrame, length: gripHeight, thickness: gripThickness }),
  };

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: {
      body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites)),
      plate: AutoMovieArchetypePart.use(plateLeaf),
      grip: AutoMovieArchetypePart.use(gripLeaf),
    },
    joins: {
      plate: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "base"), AutoMovieArchetypePart.ref("plate", "base")),
      grip: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "gripMount"), AutoMovieArchetypePart.ref("grip", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      tip: AutoMovieArchetypePart.ref("body", "tip"),
      mouth: AutoMovieArchetypePart.ref("body", "mouth"),
    },
    sites: {
      tip: AutoMovieArchetypePart.ref("body", "tip"),
      mouth: AutoMovieArchetypePart.ref("body", "mouth"),
      grip: AutoMovieArchetypePart.ref("body", "grip"),
    },
    totalKg: mass,
  });
}
