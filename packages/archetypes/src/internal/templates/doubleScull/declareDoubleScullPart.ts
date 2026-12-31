import type {
  IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartDeclaredFrame,
  IAutoMoviePartLeaf, IAutoMoviePartPort, IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Frame = IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Join = IAutoMoviePartAssembly["joins"][string];
type Dimension =
  | "length" | "beam" | "draft" | "depth" | "mass" | "seatHeight" | "slideTravel"
  | "oarLength" | "oarInboard" | "bladeLength" | "bladeWidth";
type Colored = "hull" | "deck" | "carbon" | "board";
interface IData { readonly colors: Readonly<Record<Colored, string>>; readonly reference: Readonly<Record<Dimension, number>>; }
interface IInput extends Readonly<Partial<Record<Dimension, E>>> {
  readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
const half = (v: E): E => AutoMovieArchetypeMeasure.product([0.5, v]);
const scale = (v: E, f: number): E => AutoMovieArchetypeMeasure.product([f, v]);
const minus = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
const plus = (a: E, b: E): E => AutoMovieArchetypeMeasure.sum([a, b]);
function signed(sign: 1 | -1, value: E): E {
  return sign < 0 ? AutoMovieArchetypeMeasure.product([-1, value]) : value;
}
function place(xyz: readonly [E, E, E], turns: readonly { readonly axis: "x" | "y" | "z"; readonly degrees: number }[] = []): Frame { return { type: "turns", xyz, turns }; }
function port(frame: Frame, accepts: IAutoMoviePartPort["accepts"] = "both"): IAutoMoviePartPort { return { frame, accepts }; }
function matter(kind: AutoMovieArchetypeMatter.Kind, color: string): AutoMovieArchetypeMatter.Matter { return { ...AutoMovieArchetypeMatter.shared(kind), color }; }

/** A racing shell for two rowers with two sculls each. */
export function declareDoubleScullPart(params: IInput, data: IData): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const size = (name: Dimension): E => params[name] ?? data.reference[name];
  const length = size("length");
  const beam = size("beam");
  const draft = size("draft");
  const depth = size("depth");
  const seatHeight = size("seatHeight");
  const slideTravel = size("slideTravel");
  const oarLength = size("oarLength");
  const oarInboard = size("oarInboard");
  const bladeLength = size("bladeLength");
  const bladeWidth = size("bladeWidth");
  const outboard: E = minus(oarLength, oarInboard);
  const bladeCenter: E = minus(outboard, half(bladeLength));
  const gripCenter: E = minus(0, half(oarInboard));
  const hullHeight: E = plus(depth, draft);
  const hullY: E = half(minus(depth, draft));
  const seatY: E = plus(minus(0, draft), seatHeight);
  const bowZ: E = scale(half(length), 0.32);
  const strokeZ: E = scale(half(length), -0.32);
  const lockX: E = plus(half(beam), scale(beam, 0.5));
  const lockY: E = plus(depth, scale(seatHeight, 0.4));

  const mounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    hullMount: port(place([0, hullY, 0]), "support"),
    bowSlideMount: port(place([0, seatY, bowZ], [{ axis: "x", degrees: 90 }]), "support"),
    strokeSlideMount: port(place([0, seatY, strokeZ], [{ axis: "x", degrees: 90 }]), "support"),
    bowLeftFootMount: port(place([scale(beam, -0.2), plus(seatY, scale(seatHeight, 0.2)), minus(bowZ, scale(length, 0.09))]), "support"),
    bowRightFootMount: port(place([scale(beam, 0.2), plus(seatY, scale(seatHeight, 0.2)), minus(bowZ, scale(length, 0.09))]), "support"),
    strokeLeftFootMount: port(place([scale(beam, -0.2), plus(seatY, scale(seatHeight, 0.2)), minus(strokeZ, scale(length, 0.09))]), "support"),
    strokeRightFootMount: port(place([scale(beam, 0.2), plus(seatY, scale(seatHeight, 0.2)), minus(strokeZ, scale(length, 0.09))]), "support"),
    bowLeftLock: port(place([AutoMovieArchetypeMeasure.product([-1, lockX]), lockY, bowZ]), "support"),
    bowRightLock: port(place([lockX, lockY, bowZ]), "support"),
    strokeLeftLock: port(place([AutoMovieArchetypeMeasure.product([-1, lockX]), lockY, strokeZ]), "support"),
    strokeRightLock: port(place([lockX, lockY, strokeZ]), "support"),
  };
  const sites: Record<string, Site> = {
    bowSeat: AutoMovieArchetypeContact.seat({ frame: place([0, seatY, bowZ]), width: scale(beam, 0.55), depth: scale(length, 0.08) }),
    strokeSeat: AutoMovieArchetypeContact.seat({ frame: place([0, seatY, strokeZ]), width: scale(beam, 0.55), depth: scale(length, 0.08) }),
    bowLeftFoot: AutoMovieArchetypeContact.pad({ frame: place([scale(beam, -0.2), plus(seatY, scale(seatHeight, 0.2)), minus(bowZ, scale(length, 0.09))]), width: scale(beam, 0.2), depth: scale(length, 0.05) }),
    bowRightFoot: AutoMovieArchetypeContact.pad({ frame: place([scale(beam, 0.2), plus(seatY, scale(seatHeight, 0.2)), minus(bowZ, scale(length, 0.09))]), width: scale(beam, 0.2), depth: scale(length, 0.05) }),
    strokeLeftFoot: AutoMovieArchetypeContact.pad({ frame: place([scale(beam, -0.2), plus(seatY, scale(seatHeight, 0.2)), minus(strokeZ, scale(length, 0.09))]), width: scale(beam, 0.2), depth: scale(length, 0.05) }),
    strokeRightFoot: AutoMovieArchetypeContact.pad({ frame: place([scale(beam, 0.2), plus(seatY, scale(seatHeight, 0.2)), minus(strokeZ, scale(length, 0.09))]), width: scale(beam, 0.2), depth: scale(length, 0.05) }),
  };
  const uses: Record<string, IAutoMoviePartUse> = { body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mounts, sites)) };
  const joins: Record<string, Join> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const publicSites: Record<string, IAutoMoviePartAssembly.IRef> = {};
  const attach = (name: string, mount: string, leaf: IAutoMoviePartLeaf): void => {
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", mount), AutoMovieArchetypePart.ref(name, "base"));
  };
  const boxLeaf = (w: E, h: E, d: E, color: string, kind: AutoMovieArchetypeMatter.Kind, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: { ...matter(kind, color), shape: { type: "box", width: w, height: h, depth: d } },
      ports: { base: port(place([0, 0, 0])) },
      ...(drawing === undefined ? {} : { drawing }),
    });
  attach("hull", "hullMount", boxLeaf(beam, hullHeight, length, colors.hull, "composite", params.drawings?.["body-hull"]));
  const seats: readonly (readonly ["bow" | "stroke", "bowSlideMount" | "strokeSlideMount"])[] = [
    ["bow", "bowSlideMount"], ["stroke", "strokeSlideMount"],
  ];
  for (const [station, mount] of seats) {
    const frameName = `${station}SeatFrame`;
    uses[frameName] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
      base: port(place([0, 0, 0]), "both"),
      loadMount: port(place([0, 0, 0]), "support"),
    }, {
      seat: AutoMovieArchetypeContact.seat({ frame: place([0, 0, 0]), width: scale(beam, 0.55), depth: scale(length, 0.08) }),
    }));
    joins[`${station}Slide`] = AutoMovieArchetypePart.slide(
      AutoMovieArchetypePart.ref("body", mount),
      AutoMovieArchetypePart.ref(frameName, "base"),
      [0, slideTravel],
    );
    controls[`${station}Slide`] = { joint: `${station}Slide` };
    uses[`${station}Seat`] = AutoMovieArchetypePart.use(boxLeaf(scale(beam, 0.55), scale(seatHeight, 0.1), scale(length, 0.08), colors.board, "composite"));
    joins[`${station}SeatMount`] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(frameName, "loadMount"),
      AutoMovieArchetypePart.ref(`${station}Seat`, "base"),
    );
    publicSites[`${station}Seat`] = AutoMovieArchetypePart.ref(frameName, "seat");
  }
  const feet: readonly (readonly ["bow" | "stroke", "Left" | "Right", "bowLeftFootMount" | "bowRightFootMount" | "strokeLeftFootMount" | "strokeRightFootMount"])[] = [
    ["bow", "Left", "bowLeftFootMount"], ["bow", "Right", "bowRightFootMount"],
    ["stroke", "Left", "strokeLeftFootMount"], ["stroke", "Right", "strokeRightFootMount"],
  ];
  for (const [station, side, mount] of feet) {
    const name = `${station}${side}Foot`;
    attach(name, mount, boxLeaf(scale(beam, 0.2), scale(seatHeight, 0.06), scale(length, 0.05), colors.carbon, "composite"));
    publicSites[name] = AutoMovieArchetypePart.ref("body", name);
  }
  const sides: readonly (readonly ["Left" | "Right", 1 | -1, "bowLeftLock" | "bowRightLock" | "strokeLeftLock" | "strokeRightLock", "bow" | "stroke", E])[] = [
    ["Left", -1, "bowLeftLock", "bow", bowZ],
    ["Right", 1, "bowRightLock", "bow", bowZ],
    ["Left", -1, "strokeLeftLock", "stroke", strokeZ],
    ["Right", 1, "strokeRightLock", "stroke", strokeZ],
  ];
  for (const [side, sign, lockPort, station, stationZ] of sides) {
    const name = `${station}${side}OarFrame`;
    const sweep = `${station}${side}Sweep`;
    uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
      base: port(place([0, 0, 0]), "both"),
      shaftMount: port(place([signed(sign, plus(gripCenter, half(minus(outboard, gripCenter)))), 0, 0], [{ axis: "z", degrees: -90 }]), "support"),
      bladeMount: port(place([signed(sign, bladeCenter), 0, 0]), "support"),
      gripPort: port(place([signed(sign, gripCenter), 0, 0]), "both"),
      tipPort: port(place([signed(sign, outboard), 0, 0], [{ axis: "z", degrees: sign < 0 ? 90 : -90 }]), "both"),
    }, {
      [`${station}${side}Grip`]: AutoMovieArchetypeContact.grip({
        frame: place([signed(sign, gripCenter), 0, 0]),
        length: oarInboard,
        radius: scale(beam, 0.08),
      }),
      [`${station}${side}Tip`]: AutoMovieArchetypeContact.pad({
        frame: place([signed(sign, outboard), 0, 0], [{ axis: "z", degrees: sign < 0 ? 90 : -90 }]),
        width: scale(beam, 0.08),
        depth: bladeWidth,
      }),
    }));
    joins[sweep] = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("body", lockPort),
      AutoMovieArchetypePart.ref(name, "base"),
      [-60, 60],
    );
    controls[sweep] = { joint: sweep };
    const shaftLength: E = minus(outboard, gripCenter);
    const shaftName = `${station}${side}Shaft`;
    uses[shaftName] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...matter("composite", colors.carbon), shape: { type: "cylinder", radius: scale(beam, 0.08), height: shaftLength } },
      ports: { base: port(place([0, 0, 0])) },
    }));
    joins[`${shaftName}Mount`] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(name, "shaftMount"),
      AutoMovieArchetypePart.ref(shaftName, "base"),
    );
    const bladeName = `${station}${side}Blade`;
    uses[bladeName] = AutoMovieArchetypePart.use(boxLeaf(bladeLength, scale(beam, 0.05), bladeWidth, colors.deck, "composite"));
    joins[`${bladeName}Mount`] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(name, "bladeMount"),
      AutoMovieArchetypePart.ref(bladeName, "base"),
    );
    publicSites[`${station}${side}Grip`] = AutoMovieArchetypePart.ref(name, `${station}${side}Grip`);
    publicSites[`${station}${side}Tip`] = AutoMovieArchetypePart.ref(name, `${station}${side}Tip`);
    void stationZ;
  }
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("body", "base") },
    sites: publicSites,
    controls,
    totalKg: size("mass"),
  });
}