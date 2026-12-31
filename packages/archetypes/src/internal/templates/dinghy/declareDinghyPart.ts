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
  | "length" | "beam" | "draft" | "depth" | "mass" | "mastAhead" | "mastHeight"
  | "boomLength" | "boardDepth" | "rudderDepth";
type Colored = "hull" | "deck" | "sail" | "metal";
interface IData { readonly colors: Readonly<Record<Colored, string>>; readonly reference: Readonly<Record<Dimension, number>>; }
interface IInput extends Readonly<Partial<Record<Dimension, E>>> {
  readonly jib?: "fitted" | "none";
  readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
const half = (v: E): E => AutoMovieArchetypeMeasure.product([0.5, v]);
const scale = (v: E, f: number): E => AutoMovieArchetypeMeasure.product([f, v]);
const minus = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
const plus = (a: E, b: E): E => AutoMovieArchetypeMeasure.sum([a, b]);
function place(xyz: readonly [E, E, E], turns: readonly { readonly axis: "x" | "y" | "z"; readonly degrees: number }[] = []): Frame { return { type: "turns", xyz, turns }; }
function port(frame: Frame, accepts: IAutoMoviePartPort["accepts"] = "both"): IAutoMoviePartPort { return { frame, accepts }; }
function matter(kind: AutoMovieArchetypeMatter.Kind, color: string): AutoMovieArchetypeMatter.Matter { return { ...AutoMovieArchetypeMatter.shared(kind), color }; }

/** A small sailing dinghy with mast, boom, daggerboard and rudder. */
export function declareDinghyPart(params: IInput, data: IData): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const size = (name: Dimension): E => params[name] ?? data.reference[name];
  const length = size("length");
  const beam = size("beam");
  const draft = size("draft");
  const depth = size("depth");
  const mastAhead = size("mastAhead");
  const mastHeight = size("mastHeight");
  const boomLength = size("boomLength");
  const boardDepth = size("boardDepth");
  const rudderDepth = size("rudderDepth");
  const hullHeight: E = plus(depth, draft);
  const hullY: E = half(minus(depth, draft));
  const deckY: E = depth;
  const boomY: E = plus(depth, scale(mastHeight, 0.6));
  const mastY: E = plus(depth, half(mastHeight));
  const sternZ: E = minus(0, half(length));

  const mounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    hullMount: port(place([0, hullY, 0]), "support"),
    deckMount: port(place([0, deckY, 0]), "support"),
    mastMount: port(place([0, mastY, mastAhead]), "support"),
    boomMount: port(place([0, boomY, minus(mastAhead, scale(boomLength, 0.35))]), "support"),
    sailMount: port(place([0, plus(depth, scale(mastHeight, 0.55)), minus(mastAhead, half(boomLength))]), "support"),
    jibMount: port(place([0, plus(depth, scale(mastHeight, 0.4)), plus(mastAhead, scale(length, 0.16))]), "support"),
    boardPivot: port(place([0, minus(0, draft), 0]), "support"),
    rudderPivot: port(place([0, 0, sternZ]), "support"),
    helmPort: port(place([0, deckY, scale(length, -0.28)]), "both"),
    crewPort: port(place([0, deckY, scale(length, 0.05)]), "both"),
  };
  const sites: Record<string, Site> = {
    helmTop: AutoMovieArchetypeContact.top({ frame: place([0, deckY, scale(length, -0.28)]), width: scale(beam, 0.3), depth: scale(length, 0.2) }),
    crewTop: AutoMovieArchetypeContact.top({ frame: place([0, deckY, scale(length, 0.05)]), width: scale(beam, 0.35), depth: scale(length, 0.25) }),
    boom: AutoMovieArchetypeContact.point({ frame: place([0, boomY, minus(mastAhead, boomLength)]) }),
    jib: AutoMovieArchetypeContact.point({ frame: place([0, plus(depth, scale(mastHeight, 0.4)), plus(mastAhead, scale(length, 0.16))]) }),
    daggerboard: AutoMovieArchetypeContact.point({ frame: place([0, minus(0, draft), 0]) }),
    rudder: AutoMovieArchetypeContact.point({ frame: place([0, 0, sternZ]) }),
    tillerEnd: AutoMovieArchetypeContact.point({ frame: place([0, plus(deckY, scale(mastHeight, 0.2)), sternZ]) }),
    mainSheet: AutoMovieArchetypeContact.point({ frame: place([0, boomY, scale(length, -0.15)]) }),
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
  attach("hull", "hullMount", boxLeaf(beam, hullHeight, length, colors.hull, "epoxyGlassFibre", params.drawings?.["body-hull"]));
  attach("deck", "deckMount", boxLeaf(scale(beam, 0.9), scale(draft, 0.3), scale(length, 0.9), colors.deck, "wood"));
  attach("mast", "mastMount", boxLeaf(scale(beam, 0.04), mastHeight, scale(beam, 0.04), colors.metal, "aluminium"));
  attach("boom", "boomMount", boxLeaf(scale(beam, 0.04), scale(beam, 0.04), boomLength, colors.metal, "aluminium"));
  attach("sail", "sailMount", boxLeaf(scale(boomLength, 0.9), scale(mastHeight, 0.7), scale(boomLength, 0.04), colors.sail, "fabric"));
  if (params.jib !== "none") {
    attach("jib", "jibMount", boxLeaf(scale(beam, 0.8), scale(mastHeight, 0.45), scale(beam, 0.03), colors.sail, "fabric"));
  }
  uses.daggerboard = AutoMovieArchetypePart.use(boxLeaf(scale(beam, 0.12), boardDepth, scale(length, 0.16), colors.metal, "aluminium"));
  joins.daggerboard = AutoMovieArchetypePart.slide(
    AutoMovieArchetypePart.ref("body", "boardPivot"),
    AutoMovieArchetypePart.ref("daggerboard", "base"),
    [minus(0, boardDepth), 0],
  );
  controls.daggerboard = { joint: "daggerboard" };
  uses.rudder = AutoMovieArchetypePart.use(boxLeaf(scale(beam, 0.08), rudderDepth, scale(length, 0.08), colors.metal, "aluminium"));
  joins.rudder = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("body", "rudderPivot"),
    AutoMovieArchetypePart.ref("rudder", "base"),
    [-60, 60],
  );
  controls.rudder = { joint: "rudder" };
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      helmTop: AutoMovieArchetypePart.ref("body", "helmPort"),
      crewTop: AutoMovieArchetypePart.ref("body", "crewPort"),
    },
    sites: {
      helmTop: AutoMovieArchetypePart.ref("body", "helmTop"),
      crewTop: AutoMovieArchetypePart.ref("body", "crewTop"),
      boom: AutoMovieArchetypePart.ref("body", "boom"),
      jib: AutoMovieArchetypePart.ref("body", "jib"),
      daggerboard: AutoMovieArchetypePart.ref("body", "daggerboard"),
      rudder: AutoMovieArchetypePart.ref("body", "rudder"),
      tillerEnd: AutoMovieArchetypePart.ref("body", "tillerEnd"),
      mainSheet: AutoMovieArchetypePart.ref("body", "mainSheet"),
    },
    controls,
    totalKg: size("mass"),
  });
}