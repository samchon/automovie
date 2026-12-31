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
type Kind = "oared" | "squareSail" | "wheelhouse";
type Dimension = "length" | "beam" | "draft" | "freeboard" | "mass" | "mastHeight";
type Colored = "hull" | "deck" | "sail" | "trim";
interface IData { readonly colors: Readonly<Record<Colored, string>>; readonly reference: Readonly<Record<Dimension, number>>; }
interface IInput extends Readonly<Partial<Record<Dimension, E>>> {
  readonly kind?: Kind;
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

/** A scenic historical ship with oars, square sails or a wheelhouse. */
export function declareScenicShipPart(params: IInput, data: IData): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const sizes: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, number>>>>> = {
    oared: { length: 20, beam: 4.4, draft: 0.8, freeboard: 0.65, mass: 12000, mastHeight: 6 },
    squareSail: { length: 44, beam: 9, draft: 2.4, freeboard: 2.5, mass: 450000, mastHeight: 26 },
    wheelhouse: { length: 19, beam: 5.4, draft: 1.1, freeboard: 1, mass: 45000, mastHeight: 7 },
  };
  const kind: Kind = params.kind ?? "squareSail";
  const size = (name: Dimension): E => params[name] ?? sizes[kind][name] ?? data.reference[name];
  const length = size("length");
  const beam = size("beam");
  const draft = size("draft");
  const freeboard = size("freeboard");
  const mastHeight = size("mastHeight");
  const hullHeight: E = plus(freeboard, draft);
  const hullY: E = half(minus(freeboard, draft));
  const deckY: E = freeboard;
  const sternZ: E = minus(0, half(length));
  const mastZ: E = scale(length, 0.05);
  const mastY: E = plus(deckY, half(mastHeight));

  const mounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    hullMount: port(place([0, hullY, 0]), "support"),
    deckMount: port(place([0, plus(deckY, scale(freeboard, 0.02)), 0]), "support"),
    mastMount: port(place([0, mastY, mastZ]), "support"),
    sailMount: port(place([0, plus(deckY, scale(mastHeight, 0.55)), minus(mastZ, scale(length, 0.1))]), "support"),
    houseMount: port(place([0, plus(deckY, scale(freeboard, 0.4)), minus(sternZ, scale(length, -0.12))]), "support"),
    rudderPivot: port(place([0, minus(0, draft), sternZ]), "support"),
    topPort: port(place([0, deckY, 0]), "both"),
    boardingPort: port(place([half(beam), deckY, scale(length, 0.12)]), "both"),
    helmPort: port(place([0, deckY, scale(length, -0.28)]), "both"),
  };
  const sites: Record<string, Site> = {
    top: AutoMovieArchetypeContact.top({ frame: place([0, deckY, 0]), width: beam, depth: scale(length, 0.8) }),
    boarding: AutoMovieArchetypeContact.pad({ frame: place([half(beam), deckY, scale(length, 0.12)]), width: scale(beam, 0.25), depth: scale(length, 0.15) }),
    helm: AutoMovieArchetypeContact.point({ frame: place([0, deckY, scale(length, -0.28)]) }),
    rudder: AutoMovieArchetypeContact.point({ frame: place([0, minus(0, draft), sternZ]) }),
  };
  const uses: Record<string, IAutoMoviePartUse> = { body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mounts, sites)) };
  const joins: Record<string, Join> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const attach = (name: string, mount: string, leaf: IAutoMoviePartLeaf): void => {
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", mount), AutoMovieArchetypePart.ref(name, "base"));
  };
  const boxLeaf = (w: E, h: E, d: E, color: string, kindOf: AutoMovieArchetypeMatter.Kind, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: { ...matter(kindOf, color), shape: { type: "box", width: w, height: h, depth: d } },
      ports: { base: port(place([0, 0, 0])) },
      ...(drawing === undefined ? {} : { drawing }),
    });
  attach("hull", "hullMount", boxLeaf(beam, hullHeight, length, colors.hull, "oak", params.drawings?.["body-hull"]));
  attach("deck", "deckMount", boxLeaf(scale(beam, 0.94), scale(freeboard, 0.04), scale(length, 0.94), colors.deck, "oak"));
  attach("mast", "mastMount", boxLeaf(scale(beam, 0.05), mastHeight, scale(beam, 0.05), colors.trim, "pine"));
  if (kind === "squareSail") {
    attach("sail", "sailMount", boxLeaf(scale(beam, 0.7), scale(mastHeight, 0.6), scale(beam, 0.04), colors.sail, "fabric"));
  } else if (kind === "wheelhouse") {
    attach("wheelhouse", "houseMount", boxLeaf(scale(beam, 0.5), scale(freeboard, 0.9), scale(length, 0.22), colors.trim, "oak"));
  } else {
    const oarSides: readonly (readonly [1 | -1, string])[] = [[-1, "port"], [1, "starboard"]];
    for (const [sign, label] of oarSides) {
      for (const [index, zFactor] of [[0, 0.2], [1, -0.06]] as const) {
        const z = scale(length, zFactor);
        const frameName = `${label}Oar${index}`;
        mounts[`${frameName}Pivot`] = port(place([scale(beam, sign * 0.5), plus(deckY, scale(freeboard, 0.15)), z]), "support");
        uses[frameName] = AutoMovieArchetypePart.use(boxLeaf(scale(beam, 1.4), scale(beam, 0.03), scale(beam, 0.04), colors.trim, "pine"));
        joins[`${frameName}Sweep`] = AutoMovieArchetypePart.hinge(
          AutoMovieArchetypePart.ref("body", `${frameName}Pivot`),
          AutoMovieArchetypePart.ref(frameName, "base"),
          [-45, 45],
        );
        controls[`${frameName}Sweep`] = { joint: `${frameName}Sweep` };
      }
    }
  }
  uses.rudder = AutoMovieArchetypePart.use(boxLeaf(scale(beam, 0.06), draft, scale(length, 0.08), colors.trim, "oak"));
  joins.rudder = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("body", "rudderPivot"),
    AutoMovieArchetypePart.ref("rudder", "base"),
    [-45, 45],
  );
  controls.rudder = { joint: "rudder" };
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      top: AutoMovieArchetypePart.ref("body", "topPort"),
      boarding: AutoMovieArchetypePart.ref("body", "boardingPort"),
      helm: AutoMovieArchetypePart.ref("body", "helmPort"),
    },
    sites: {
      top: AutoMovieArchetypePart.ref("body", "top"),
      boarding: AutoMovieArchetypePart.ref("body", "boarding"),
      helm: AutoMovieArchetypePart.ref("body", "helm"),
      rudder: AutoMovieArchetypePart.ref("body", "rudder"),
    },
    controls,
    totalKg: size("mass"),
  });
}