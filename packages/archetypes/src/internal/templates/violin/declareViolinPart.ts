import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeViolin } from "../../../templates/music/AutoMovieArchetypeViolin";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const MAPLE = AutoMovieArchetypeMatter.weighed("maple");
const SPRUCE = AutoMovieArchetypeMatter.weighed("spruce");
const EBONY = AutoMovieArchetypeMatter.weighed("ebony");
const STEEL = AutoMovieArchetypeMatter.weighed("steel");

const SIZES: Readonly<Record<AutoMovieArchetypeViolin.Size, Readonly<Record<Exclude<AutoMovieArchetypeViolin.Dimension, "mass">, number>>>> = {
  "1/4": { bodyLength: 0.285, upperBout: 0.133, waist: 0.091, lowerBout: 0.163, rib: 0.026, neck: 0.106, neckThickness: 0.0155, fingerboard: 0.02, nutSpacing: 0.013, bridgeSpacing: 0.026, bridgeHeight: 0.03, scale: 0.267 },
  "1/2": { bodyLength: 0.32, upperBout: 0.145, waist: 0.097, lowerBout: 0.182, rib: 0.028, neck: 0.114, neckThickness: 0.0165, fingerboard: 0.021, nutSpacing: 0.0135, bridgeSpacing: 0.028, bridgeHeight: 0.03, scale: 0.287 },
  "3/4": { bodyLength: 0.335, upperBout: 0.156, waist: 0.105, lowerBout: 0.195, rib: 0.029, neck: 0.122, neckThickness: 0.0175, fingerboard: 0.022, nutSpacing: 0.015, bridgeSpacing: 0.031, bridgeHeight: 0.032, scale: 0.307 },
  "7/8": { bodyLength: 0.345, upperBout: 0.162, waist: 0.109, lowerBout: 0.2, rib: 0.0295, neck: 0.126, neckThickness: 0.0185, fingerboard: 0.0235, nutSpacing: 0.0165, bridgeSpacing: 0.033, bridgeHeight: 0.032, scale: 0.317 },
  "4/4": { bodyLength: 0.355, upperBout: 0.168, waist: 0.116, lowerBout: 0.206, rib: 0.03, neck: 0.138, neckThickness: 0.0195, fingerboard: 0.0245, nutSpacing: 0.0165, bridgeSpacing: 0.034, bridgeHeight: 0.033, scale: 0.327 },
};

/** A violin lying on its back with neck along `+X` and `string1` on `+Z` (or `-Z` if left-handed). */
export function declareViolinPart(params: AutoMovieArchetypeViolin.IPartParams = {}): IAutoMoviePartAssembly {
  const sold: AutoMovieArchetypeViolin.Size = params.size ?? "4/4";
  const ref = SIZES[sold];
  const high = params.handed === "left" ? -1 : 1;
  const b = {
    stops: params.build?.stops ?? 24,
    plate: params.build?.plate ?? 0.105,
    pegboxLean: params.build?.pegboxLean ?? 0.2,
    string: params.build?.string ?? 0.07,
    neck: params.build?.neck ?? { board: 0.29, flare: 1.755, length: 0.826, projection: 0.818 },
    pegs: params.build?.pegs ?? { along: [0.27, 0.8, 0.48, 0.07] as const },
    endButton: params.build?.endButton ?? ([0.2, 0.03, 0.02] as const),
  };
  const bodyLength: Measure = params.bodyLength ?? ref.bodyLength;
  const lowerBout: Measure = params.lowerBout ?? ref.lowerBout;
  const scale: Measure = params.scale ?? ref.scale;
  const neck: Measure = params.neck ?? ref.neck;
  const neckThickness: Measure = params.neckThickness ?? ref.neckThickness;
  const fingerboard: Measure = params.fingerboard ?? ref.fingerboard;
  const nutSpacing: Measure = params.nutSpacing ?? ref.nutSpacing;
  const bridgeSpacing: Measure = params.bridgeSpacing ?? ref.bridgeSpacing;
  const bridgeHeight: Measure = params.bridgeHeight ?? ref.bridgeHeight;
  const rib: Measure = params.rib ?? ref.rib;
  const scroll: Measure = params.scroll ?? 0.09;
  const kg: number | undefined = params.kg ?? (sold === "4/4" && Object.keys(params).length === 0 ? 0.45 : undefined);
  const w = (d: number) => (kg === undefined ? { type: "density" as const, kgPerM3: d } : { type: "allocated" as const, density: d });

  const boardT = AutoMovieArchetypeMeasure.product([b.neck.board, fingerboard]);
  const depth = AutoMovieArchetypeMeasure.ratio(rib, 1 - 2 * b.plate);
  const middle = AutoMovieArchetypeMeasure.product([0.5, depth]);
  const pegboxLen = AutoMovieArchetypeMeasure.difference(scroll, fingerboard);
  const bridgeX = AutoMovieArchetypeMeasure.difference(neck, scale);
  const boardLen = AutoMovieArchetypeMeasure.product([b.neck.length, scale]);
  const strR = AutoMovieArchetypeMeasure.product([0.5 * b.string / 3, bridgeSpacing]);
  const bowX = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([bridgeX, AutoMovieArchetypeMeasure.difference(neck, boardLen)])]);
  const bodyTop = AutoMovieArchetypeMeasure.sum([middle, middle]);

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = { base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") };
  const bodySites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};

  const add = (owner: string, mp: Record<string, IAutoMoviePartPort>, key: string, matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>, shape: IAutoMoviePartLeaf["element"]["shape"], frame: ReturnType<typeof AutoMovieArchetypeLocalFrame.quaternion> | ReturnType<typeof AutoMovieArchetypeLocalFrame.facing>, d: number): void => {
    uses[key] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...matter, shape, weight: w(d) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    mp[`piece:${key}`] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    joins[key] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(owner, `piece:${key}`), AutoMovieArchetypePart.ref(key, "origin"));
  };
  const addStrut = (owner: string, mp: Record<string, IAutoMoviePartPort>, key: string, r: Measure, from: Point, to: Point, matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>, d: number): void => {
    add(owner, mp, key, matter, { type: "strut", from: { part: null, offset: { x: from[0], y: from[1], z: from[2] } }, to: { part: null, offset: { x: to[0], y: to[1], z: to[2] } }, wall: { from: { outer: r, inner: 0 }, to: { outer: r, inner: 0 } } }, IDENTITY_FRAME, d);
  };
  const addSite = (key: string, site: Site): void => {
    bodyPorts[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    bodySites[key] = site;
    ports[key] = AutoMovieArchetypePart.ref("body", key);
    sites[key] = AutoMovieArchetypePart.ref("body", key);
  };

  add("body", bodyPorts, "body", MAPLE, { type: "box", width: bodyLength, height: depth, depth: lowerBout }, AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.product([-0.5, bodyLength]), middle, 0], [0, 0, 0, 1]), 306);
  add("body", bodyPorts, "belly", SPRUCE, { type: "box", width: bodyLength, height: AutoMovieArchetypeMeasure.product([b.plate, depth]), depth: lowerBout }, AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.product([-0.5, bodyLength]), AutoMovieArchetypeMeasure.difference(bodyTop, AutoMovieArchetypeMeasure.product([0.5 * b.plate, depth])), 0], [0, 0, 0, 1]), 450);
  add("body", bodyPorts, "neck", MAPLE, { type: "box", width: neck, height: AutoMovieArchetypeMeasure.difference(neckThickness, boardT), depth: fingerboard }, AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.product([0.5, neck]), middle, 0], [0, 0, 0, 1]), 700);
  add("body", bodyPorts, "fingerboard", EBONY, { type: "box", width: boardLen, height: boardT, depth: fingerboard }, AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.difference(neck, AutoMovieArchetypeMeasure.product([0.5, boardLen])), AutoMovieArchetypeMeasure.sum([bodyTop, AutoMovieArchetypeMeasure.product([0.5, boardT])]), 0], [0, 0, 0, 1]), 1100);
  add("body", bodyPorts, "bridge", MAPLE, { type: "box", width: AutoMovieArchetypeMeasure.product([0.136, bridgeHeight]), height: bridgeHeight, depth: bridgeSpacing }, AutoMovieArchetypeLocalFrame.quaternion([bridgeX, AutoMovieArchetypeMeasure.sum([bodyTop, AutoMovieArchetypeMeasure.product([0.5, bridgeHeight])]), 0], [0, 0, 0, 1]), 700);
  add("body", bodyPorts, "pegbox", MAPLE, { type: "box", width: pegboxLen, height: fingerboard, depth: fingerboard }, AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.sum([neck, AutoMovieArchetypeMeasure.product([0.5, pegboxLen])]), AutoMovieArchetypeMeasure.difference(middle, AutoMovieArchetypeMeasure.product([0.5 * b.pegboxLean, pegboxLen])), 0], [0, 0, 0, 1]), 700);
  addStrut("body", bodyPorts, "endButton", AutoMovieArchetypeMeasure.product([b.endButton[0], bridgeSpacing]), [AutoMovieArchetypeMeasure.product([-(1 + b.endButton[1]), bodyLength]), middle, 0], [AutoMovieArchetypeMeasure.product([b.endButton[2] - 1, bodyLength]), middle, 0], EBONY, 1100);

  addSite("neck", AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([0.5, neck]), AutoMovieArchetypeMeasure.sum([bodyTop, AutoMovieArchetypeMeasure.product([0.5, boardT])]), 0], [0, 1, 0], [1, 0, 0]), length: neck, radius: AutoMovieArchetypeMeasure.product([0.5, neckThickness]), material: "wood" }));

  const shares = [0.5, 1 / 6, -1 / 6, -0.5] as const;
  for (let i = 0; i < 4; i++) {
    const id = `string${i + 1}`;
    const sh = shares[i]!;
    const side = i < 2 ? 1 : -1;
    const atNut: Point = [neck, AutoMovieArchetypeMeasure.sum([bodyTop, boardT, strR]), AutoMovieArchetypeMeasure.product([sh * high, nutSpacing])];
    const atBridge: Point = [bridgeX, AutoMovieArchetypeMeasure.sum([bodyTop, bridgeHeight, strR]), AutoMovieArchetypeMeasure.product([sh * high, bridgeSpacing])];
    addStrut("body", bodyPorts, id, strR, atBridge, atNut, STEEL, 7850);
    const mid: Point = [
      AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([atBridge[0], atNut[0]])]),
      AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([atBridge[1], atNut[1]])]),
      AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([atBridge[2], atNut[2]])]),
    ];
    addSite(id, AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing(mid, [0, 1, 0], [1, 0, 0]), length: scale, radius: strR, material: "steel" }));
    addSite(`${id}Bow`, AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([bowX, AutoMovieArchetypeMeasure.sum([bodyTop, bridgeHeight]), AutoMovieArchetypeMeasure.product([sh * high, bridgeSpacing])], [0, 1, 0], [1, 0, 0]), material: "steel" }));
    for (let s = 1; s <= b.stops; s++) {
      const f = AutoMovieArchetypeMeasure.power(2, -s / 12);
      const sx = AutoMovieArchetypeMeasure.sum([bridgeX, AutoMovieArchetypeMeasure.product([f, scale])]);
      const sz = AutoMovieArchetypeMeasure.product([sh * high, AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([f, nutSpacing]), AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(1, f), bridgeSpacing])])]);
      addSite(`${id}Stop${s}`, AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([sx, AutoMovieArchetypeMeasure.sum([bodyTop, boardT]), sz], [0, 1, 0], [1, 0, 0]), material: "steel" }));
    }
    const peg = `${id}Peg`;
    const px = AutoMovieArchetypeMeasure.sum([neck, AutoMovieArchetypeMeasure.product([b.pegs.along[i]!, pegboxLen])]);
    const pf = AutoMovieArchetypeLocalFrame.facing([px, middle, 0], [0, 0, side * high], [1, 0, 0]);
    bodyPorts[`joint:${peg}`] = AutoMovieArchetypeLocalFrame.port(pf, "support");
    const pegPorts: Record<string, IAutoMoviePartPort> = { root: AutoMovieArchetypeLocalFrame.port(pf, "base") };
    addStrut(peg, pegPorts, peg, AutoMovieArchetypeMeasure.product([0.08, fingerboard]), [px, middle, AutoMovieArchetypeMeasure.product([-0.6 * side * high, fingerboard])], [px, middle, AutoMovieArchetypeMeasure.product([1.2 * side * high, fingerboard])], EBONY, 1100);
    uses[peg] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(pegPorts, {}));
    joins[peg] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", `joint:${peg}`), AutoMovieArchetypePart.ref(peg, "root"), "endless");
    controls[peg] = { joint: peg };
  }

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    controls,
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}
