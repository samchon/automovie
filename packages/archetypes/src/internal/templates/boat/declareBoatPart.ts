import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Frame = IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Join = IAutoMoviePartAssembly["joins"][string];

type Kind = "rowboat" | "canoe" | "launch" | "own";
type Model = "discovery169" | "whitehallSkiff" | "thamesSkiff" | "launch";
type Dimension =
  | "length" | "beam" | "draft" | "depth" | "mass" | "seatHeight"
  | "oarLength" | "oarInboard" | "bladeLength" | "bladeWidth";
type Colored = "hull" | "rail" | "inside" | "oar";
interface IData {
  readonly colors: Readonly<Record<Colored, string>>;
  readonly reference: Readonly<Record<Dimension, number>>;
}
interface IInput extends Readonly<Partial<Record<Dimension, E>>> {
  readonly kind?: Kind;
  readonly model?: Model;
  readonly oars?: "fitted" | "none";
  readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}

const half = (value: E): E => AutoMovieArchetypeMeasure.product([0.5, value]);
const scale = (value: E, factor: number): E => AutoMovieArchetypeMeasure.product([factor, value]);
const minus = (from: E, away: E): E => AutoMovieArchetypeMeasure.difference(from, away);
const plus = (a: E, b: E): E => AutoMovieArchetypeMeasure.sum([a, b]);
function place(
  xyz: readonly [E, E, E],
  turns: readonly { readonly axis: "x" | "y" | "z"; readonly degrees: number }[] = [],
): Frame {
  return { type: "turns", xyz, turns };
}
function port(frame: Frame, accepts: IAutoMoviePartPort["accepts"] = "both"): IAutoMoviePartPort {
  return { frame, accepts };
}
function matter(kind: AutoMovieArchetypeMatter.Kind, color: string): AutoMovieArchetypeMatter.Matter {
  return { ...AutoMovieArchetypeMatter.shared(kind), color };
}

const MODELS: Readonly<Record<Model, Readonly<Partial<Record<Dimension, number>>>>> = {
  discovery169: { length: 5.1054, beam: 0.9398, draft: 0.1016, depth: 0.4826, mass: 41.3 },
  whitehallSkiff: { length: 4.7244, beam: 1.3589, draft: 0.15, depth: 0.5, mass: 43.1 },
  thamesSkiff: { length: 4.2672, beam: 1.27, draft: 0.15, depth: 0.5, mass: 38.6 },
  launch: { length: 6.5, beam: 1.8, draft: 0.25, depth: 0.65, mass: 220 },
};

/** An open boat floating at its waterline with its bow toward +Z. */
export function declareBoatPart(params: IInput, data: IData): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const kind: Kind = params.kind ?? "rowboat";
  const model = params.model === undefined ? undefined : MODELS[params.model];
  const size = (name: Dimension): E => params[name] ?? model?.[name] ?? data.reference[name];
  const length = size("length");
  const beam = size("beam");
  const draft = size("draft");
  const depth = size("depth");
  const seatHeight = size("seatHeight");
  const halfLength = half(length);
  const halfBeam = half(beam);
  const hullHeight: E = plus(depth, draft);
  const hullY: E = half(minus(depth, draft));
  const hullLength: E = scale(length, 0.92);
  const seatY: E = minus(depth, half(seatHeight));
  const railSize: E = scale(beam, 0.06);
  const plank: E = scale(beam, 0.04);

  const mounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    hullMount: port(place([0, hullY, 0]), "support"),
    leftRailMount: port(place([minus(halfBeam, half(railSize)), depth, 0]), "support"),
    rightRailMount: port(place([minus(AutoMovieArchetypeMeasure.product([-1, halfBeam]), half(railSize)), depth, 0]), "support"),
    thwart0Mount: port(place([0, seatY, scale(hullLength, 0.22)]), "support"),
    thwart1Mount: port(place([0, seatY, scale(hullLength, -0.22)]), "support"),
    bowPort: port(place([0, depth, halfLength]), "both"),
    sternPort: port(place([0, depth, AutoMovieArchetypeMeasure.product([-1, halfLength])]), "both"),
    insidePort: port(place([0, minus(depth, scale(beam, 0.12)), 0]), "both"),
    gunwalePort: port(place([halfBeam, depth, 0]), "both"),
  };
  const sites: Record<string, Site> = {
    bow: AutoMovieArchetypeContact.point({ frame: place([0, depth, halfLength]) }),
    stern: AutoMovieArchetypeContact.point({ frame: place([0, depth, AutoMovieArchetypeMeasure.product([-1, halfLength])]) }),
    inside: AutoMovieArchetypeContact.top({
      frame: place([0, minus(depth, scale(beam, 0.12)), 0]),
      width: scale(beam, 0.72),
      depth: scale(hullLength, 0.75),
    }),
    gunwale: AutoMovieArchetypeContact.top({
      frame: place([halfBeam, depth, 0]),
      width: railSize,
      depth: hullLength,
    }),
    thwart0: AutoMovieArchetypeContact.seat({
      frame: place([0, seatY, scale(hullLength, 0.22)]),
      width: scale(beam, 0.82),
      depth: scale(beam, 0.24),
    }),
    thwart1: AutoMovieArchetypeContact.seat({
      frame: place([0, seatY, scale(hullLength, -0.22)]),
      width: scale(beam, 0.82),
      depth: scale(beam, 0.24),
    }),
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mounts, sites)),
  };
  const joins: Record<string, Join> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const attach = (name: string, mount: string, leaf: IAutoMoviePartLeaf): void => {
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", mount),
      AutoMovieArchetypePart.ref(name, "base"),
    );
  };
  const boxLeaf = (w: E, h: E, d: E, color: string, kindOf: AutoMovieArchetypeMatter.Kind, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: { ...matter(kindOf, color), shape: { type: "box", width: w, height: h, depth: d } },
      ports: { base: port(place([0, 0, 0])) },
      ...(drawing === undefined ? {} : { drawing }),
    });
  attach("hull", "hullMount", boxLeaf(beam, hullHeight, hullLength, colors.hull, "epoxyGlassFibre", params.drawings?.["body-hull"]));
  attach("leftRail", "leftRailMount", boxLeaf(railSize, railSize, hullLength, colors.rail, "wood"));
  attach("rightRail", "rightRailMount", boxLeaf(railSize, railSize, hullLength, colors.rail, "wood"));
  attach("thwart0", "thwart0Mount", boxLeaf(scale(beam, 0.82), plank, scale(beam, 0.24), colors.inside, "pine"));
  attach("thwart1", "thwart1Mount", boxLeaf(scale(beam, 0.82), plank, scale(beam, 0.24), colors.inside, "pine"));

  if (kind !== "canoe" && params.oars !== "none") {
    const oarLength = size("oarLength");
    const oarInboard = size("oarInboard");
    const bladeLength = size("bladeLength");
    const bladeWidth = size("bladeWidth");
    const oarRadius: E = scale(beam, 0.012);
    const outboard: E = minus(oarLength, oarInboard);
    const bladeCenter: E = minus(outboard, half(bladeLength));
    const gripCenter: E = minus(AutoMovieArchetypeMeasure.product([-1, oarInboard]), half(oarInboard));
    const sides: readonly (readonly ["left" | "right", 1 | -1])[] = [["left", 1], ["right", -1]];
    for (const [side, sign] of sides) {
      const lockY: E = plus(seatY, scale(beam, 0.05));
      mounts[`${side}LockPivot`] = port(place([sign < 0 ? minus(0, halfBeam) : halfBeam, lockY, scale(hullLength, 0.2)]), "support");
      uses[`${side}OarFrame`] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        base: port(place([0, 0, 0]), "both"),
        oarMount: port(place([0, 0, 0], [{ axis: "z", degrees: -90 }]), "support"),
        bladeMount: port(place([bladeCenter, 0, 0]), "support"),
        gripPort: port(place([gripCenter, 0, 0]), "both"),
        tipPort: port(place([outboard, 0, 0], [{ axis: "z", degrees: -90 }]), "both"),
      }, {
        grip: AutoMovieArchetypeContact.grip({
          frame: place([gripCenter, 0, 0]),
          length: oarInboard,
          radius: oarRadius,
        }),
        tip: AutoMovieArchetypeContact.pad({
          frame: place([outboard, 0, 0], [{ axis: "z", degrees: -90 }]),
          width: oarRadius,
          depth: bladeWidth,
        }),
      }));
      joins[`${side}Oarlock`] = AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("body", `${side}LockPivot`),
        AutoMovieArchetypePart.ref(`${side}OarFrame`, "base"),
        [-60, 60],
      );
      controls[`${side}Oarlock`] = { joint: `${side}Oarlock` };
      uses[`${side}Oar`] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: { ...matter("wood", colors.oar), shape: { type: "cylinder", radius: oarRadius, height: outboard } },
        ports: { base: port(place([0, 0, 0])) },
      }));
      joins[`${side}OarMount`] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref(`${side}OarFrame`, "oarMount"),
        AutoMovieArchetypePart.ref(`${side}Oar`, "base"),
      );
      uses[`${side}Blade`] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: { ...matter("wood", colors.oar), shape: { type: "box", width: bladeLength, height: oarRadius, depth: bladeWidth } },
        ports: { base: port(place([0, 0, 0])) },
      }));
      joins[`${side}BladeMount`] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref(`${side}OarFrame`, "bladeMount"),
        AutoMovieArchetypePart.ref(`${side}Blade`, "base"),
      );
      sites[`${side}Grip`] = AutoMovieArchetypeContact.grip({
        frame: place([sign < 0 ? minus(0, halfBeam) : halfBeam, lockY, scale(hullLength, 0.2)]),
        length: oarInboard,
        radius: oarRadius,
      });
      sites[`${side}Tip`] = AutoMovieArchetypeContact.pad({
        frame: place([sign < 0 ? minus(0, halfBeam) : halfBeam, lockY, scale(hullLength, 0.2)]),
        width: oarRadius,
        depth: bladeWidth,
      });
    }
  }
  const publicSites: Record<string, IAutoMoviePartAssembly.IRef> = {
    bow: AutoMovieArchetypePart.ref("body", "bow"),
    stern: AutoMovieArchetypePart.ref("body", "stern"),
    inside: AutoMovieArchetypePart.ref("body", "inside"),
    gunwale: AutoMovieArchetypePart.ref("body", "gunwale"),
    thwart0: AutoMovieArchetypePart.ref("body", "thwart0"),
    thwart1: AutoMovieArchetypePart.ref("body", "thwart1"),
  };
  if (uses.leftOarFrame !== undefined) {
    publicSites.leftGrip = AutoMovieArchetypePart.ref("leftOarFrame", "grip");
    publicSites.leftTip = AutoMovieArchetypePart.ref("leftOarFrame", "tip");
    publicSites.rightGrip = AutoMovieArchetypePart.ref("rightOarFrame", "grip");
    publicSites.rightTip = AutoMovieArchetypePart.ref("rightOarFrame", "tip");
  }
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      bow: AutoMovieArchetypePart.ref("body", "bowPort"),
      stern: AutoMovieArchetypePart.ref("body", "sternPort"),
      inside: AutoMovieArchetypePart.ref("body", "insidePort"),
      gunwale: AutoMovieArchetypePart.ref("body", "gunwalePort"),
    },
    sites: publicSites,
    ...(Object.keys(controls).length === 0 ? {} : { controls }),
    totalKg: size("mass"),
  });
}