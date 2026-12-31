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
type Dimension =
  | "length" | "beam" | "depth" | "draft" | "mass" | "cockpitLength" | "cockpitWidth"
  | "seatHeight" | "seatWidth" | "seatDepth" | "seatAstern" | "footAhead"
  | "footSpacing" | "footTravel" | "plateWidth" | "plateHeight";
type Colored = "hull" | "fittings" | "seat";
interface IData { readonly colors: Readonly<Record<Colored, string>>; readonly reference: Readonly<Record<Dimension, number>>; }
interface IInput extends Readonly<Partial<Record<Dimension, E>>> {
  readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
const half = (value: E): E => AutoMovieArchetypeMeasure.product([0.5, value]);
const scale = (value: E, factor: number): E => AutoMovieArchetypeMeasure.product([factor, value]);
const minus = (from: E, away: E): E => AutoMovieArchetypeMeasure.difference(from, away);
const plus = (a: E, b: E): E => AutoMovieArchetypeMeasure.sum([a, b]);
function place(xyz: readonly [E, E, E], turns: readonly { readonly axis: "x" | "y" | "z"; readonly degrees: number }[] = []): Frame { return { type: "turns", xyz, turns }; }
function port(frame: Frame, accepts: IAutoMoviePartPort["accepts"] = "both"): IAutoMoviePartPort { return { frame, accepts }; }
function matter(kind: AutoMovieArchetypeMatter.Kind, color: string): AutoMovieArchetypeMatter.Matter { return { ...AutoMovieArchetypeMatter.shared(kind), color }; }

/** A sit-inside kayak with an open cockpit and sliding footbraces. */
export function declareKayakPart(params: IInput, data: IData): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const size = (name: Dimension): E => params[name] ?? data.reference[name];
  const length = size("length");
  const beam = size("beam");
  const depth = size("depth");
  const draft = size("draft");
  const cockpitLength = size("cockpitLength");
  const cockpitWidth = size("cockpitWidth");
  const seatHeight = size("seatHeight");
  const seatWidth = size("seatWidth");
  const seatDepth = size("seatDepth");
  const seatAstern = size("seatAstern");
  const footAhead = size("footAhead");
  const footSpacing = size("footSpacing");
  const footTravel = size("footTravel");
  const plateWidth = size("plateWidth");
  const plateHeight = size("plateHeight");
  const hullHeight: E = plus(depth, draft);
  const hullY: E = half(minus(depth, draft));
  const bottomY: E = minus(0, draft);
  const seatY: E = plus(bottomY, seatHeight);
  const footY: E = plus(bottomY, scale(seatHeight, 0.6));
  const footZ: E = footAhead;
  const braceX: E = half(footSpacing);
  const coamingX: E = half(cockpitWidth);
  const coamingZ: E = half(cockpitLength);
  const seatZ: E = minus(0, seatAstern);

  const mounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    hullMount: port(place([0, hullY, 0]), "support"),
    seatMount: port(place([0, seatY, seatZ]), "support"),
    backMount: port(place([0, plus(seatY, scale(plateHeight, 0.4)), minus(seatZ, half(seatDepth))]), "support"),
    coamingFore: port(place([0, depth, coamingZ]), "support"),
    coamingAft: port(place([0, depth, AutoMovieArchetypeMeasure.product([-1, coamingZ])]), "support"),
    coamingLeft: port(place([AutoMovieArchetypeMeasure.product([-1, coamingX]), depth, 0]), "support"),
    coamingRight: port(place([coamingX, depth, 0]), "support"),
    leftFootPivot: port(place([AutoMovieArchetypeMeasure.product([-1, braceX]), footY, footZ], [{ axis: "x", degrees: 90 }]), "support"),
    rightFootPivot: port(place([braceX, footY, footZ], [{ axis: "x", degrees: 90 }]), "support"),
  };
  const sites: Record<string, Site> = {
    seat: AutoMovieArchetypeContact.seat({ frame: place([0, seatY, seatZ]), width: seatWidth, depth: seatDepth }),
    leftFoot: AutoMovieArchetypeContact.pad({ frame: place([AutoMovieArchetypeMeasure.product([-1, braceX]), footY, footZ]), width: plateWidth, depth: plateHeight }),
    rightFoot: AutoMovieArchetypeContact.pad({ frame: place([braceX, footY, footZ]), width: plateWidth, depth: plateHeight }),
  };
  const uses: Record<string, IAutoMoviePartUse> = { body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mounts, sites)) };
  const joins: Record<string, Join> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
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
  attach("hull", "hullMount", boxLeaf(beam, hullHeight, length, colors.hull, "polyethylene", params.drawings?.["body-hull"]));
  attach("seat", "seatMount", boxLeaf(seatWidth, scale(plateHeight, 0.35), seatDepth, colors.seat, "foam"));
  attach("back", "backMount", boxLeaf(seatWidth, scale(plateHeight, 0.9), scale(seatDepth, 0.12), colors.seat, "foam"));
  attach("coamingFore", "coamingFore", boxLeaf(cockpitWidth, scale(plateHeight, 0.18), scale(length, 0.02), colors.fittings, "plastic"));
  attach("coamingAft", "coamingAft", boxLeaf(cockpitWidth, scale(plateHeight, 0.18), scale(length, 0.02), colors.fittings, "plastic"));
  attach("coamingLeft", "coamingLeft", boxLeaf(scale(length, 0.02), scale(plateHeight, 0.18), cockpitLength, colors.fittings, "plastic"));
  attach("coamingRight", "coamingRight", boxLeaf(scale(length, 0.02), scale(plateHeight, 0.18), cockpitLength, colors.fittings, "plastic"));
  const brace = (name: string, pivot: string, slide: string): void => {
    uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...matter("plastic", colors.fittings), shape: { type: "box", width: plateWidth, height: plateHeight, depth: scale(plateHeight, 0.25) } },
      ports: { base: port(place([0, 0, 0])) },
    }));
    joins[slide] = AutoMovieArchetypePart.slide(
      AutoMovieArchetypePart.ref("body", pivot),
      AutoMovieArchetypePart.ref(name, "base"),
      [AutoMovieArchetypeMeasure.product([-1, footTravel]), footTravel],
    );
    controls[slide] = { joint: slide };
  };
  brace("leftFootBrace", "leftFootPivot", "leftFootSlide");
  brace("rightFootBrace", "rightFootPivot", "rightFootSlide");
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("body", "base") },
    sites: {
      seat: AutoMovieArchetypePart.ref("body", "seat"),
      leftFoot: AutoMovieArchetypePart.ref("body", "leftFoot"),
      rightFoot: AutoMovieArchetypePart.ref("body", "rightFoot"),
    },
    controls,
    totalKg: size("mass"),
  });
}