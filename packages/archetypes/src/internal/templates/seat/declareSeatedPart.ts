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
import { AutoMovieArchetypeCourse } from "../../../templates/mechanisms/AutoMovieArchetypeCourse";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeSeat } from "../../../templates/furniture/AutoMovieArchetypeSeat";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Dimension = Exclude<AutoMovieArchetypeSeat.AuthoredDimension, "mass">;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const MOST_COPIES = 0xffff_ffff;
const PLAIN = { pan: "square", base: "legs", back: "none", arms: "none", footrest: false, upholstered: false, shared: false } as const;
const FORMS: Readonly<Record<AutoMovieArchetypeSeat.Kind, AutoMovieArchetypeSeat.IForm>> = {
  dining: { ...PLAIN, name: "dining chair", back: "fixed" },
  office: { ...PLAIN, name: "office chair", base: "column", spokes: 5, back: "reclining", arms: "posts" },
  armchair: { ...PLAIN, name: "armchair", back: "fixed", arms: "panels", upholstered: true },
  stool: { ...PLAIN, name: "stool", pan: "round" },
  barStool: { ...PLAIN, name: "bar stool", pan: "round", footrest: true },
  bench: { ...PLAIN, name: "bench", back: "fixed", shared: true },
  backlessBench: { ...PLAIN, name: "backless bench", shared: true },
  sofa: { ...PLAIN, name: "sofa", base: "plinth", back: "fixed", arms: "panels", upholstered: true, shared: true },
};
const LEGGED = { slab: 0.04, leg: 0.04 } as const;
const LIFTED = { gripInset: 0.03, gripOffset: 0.1 } as const;
const SOFT = { panel: 0.03, arm: 0.05, cornerGap: 0.005 } as const;
const BENCH = { ...LEGGED, ...LIFTED, seatHeight: 0.4575, seatDepth: 0.56, seatWidth: 0.61 } as const;
const REF: Readonly<Record<AutoMovieArchetypeSeat.Kind, Readonly<{ mass: number; places?: number } & Partial<Record<Dimension, number>>>>> = {
  dining: { ...LEGGED, seatHeight: 0.445, seatDepth: 0.43, seatWidth: 0.43, backHeight: 0.41, panel: 0.03, mass: 5 },
  office: {
    slab: 0.04, panel: 0.03, arm: 0.05, seatHeight: 0.45, seatDepth: 0.455, seatWidth: 0.48,
    backHeight: 0.42, armHeight: 0.225, base: 0.3, hub: 0.08, column: 0.06, spoke: 0.04,
    caster: 0.05, casterWidth: 0.024, post: 0.024, tube: 0.002, recline: 25, mass: 15,
  },
  armchair: { ...LEGGED, ...LIFTED, ...SOFT, seatHeight: 0.42, seatDepth: 0.43, seatWidth: 0.48, backHeight: 0.41, armHeight: 0.25, mass: 20 },
  stool: { ...LEGGED, seatHeight: 0.45, seatWidth: 0.32, mass: 3 },
  barStool: { ...LEGGED, seatHeight: 0.79, seatWidth: 0.32, footrestDrop: 0.45, footrest: 0.024, tube: 0.002, mass: 6 },
  bench: { ...BENCH, backHeight: 0.455, panel: 0.03, places: 2, mass: 9 },
  backlessBench: { ...BENCH, places: 2, mass: 9 },
  sofa: { ...LEGGED, gripOffset: LIFTED.gripOffset, ...SOFT, seatHeight: 0.42, seatDepth: 0.55, seatWidth: 0.55, backHeight: 0.4, armHeight: 0.25, lip: 0.04, board: 0.03, handRoom: 0.05, places: 2, mass: 20 },
};

function alike({ base, footrest, shared, arms }: AutoMovieArchetypeSeat.IForm): AutoMovieArchetypeSeat.Kind {
  if (base === "column") return "office";
  if (base === "plinth") return "sofa";
  if (footrest) return "barStool";
  if (shared) return "bench";
  return arms === "none" ? "dining" : "armchair";
}

/** Declare a pan at its height, what carries it, and the back and arms that stand on it. */
export function declareSeatedPart(params: AutoMovieArchetypeSeat.IPartParams = {}): IAutoMoviePartAssembly {
  const { kind = "dining", form: own, places: count, mass, squeeze, fractureEnergy, drawings, ...stated } = params;
  const form: AutoMovieArchetypeSeat.IForm = own ?? FORMS[kind];
  const ref = REF[own === undefined ? kind : alike(own)];
  const size = { ...REF.sofa, ...REF.barStool, ...REF.office, ...ref } as Record<Dimension, Measure>;
  for (const key of Object.keys(stated) as Dimension[]) {
    const val = stated[key];
    if (val !== undefined) size[key] = val;
  }
  const places: number = form.shared ? (count ?? ref.places ?? 2) : 1;
  const each: number = mass ?? ref.mass;
  const cornered = form.arms === "panels" && form.back !== "none";
  const roundBar = form.base === "legs" && form.footrest && form.pan === "round";
  if (!roundBar && !cornered) return buildSeat(size, form, places, each, squeeze, fractureEnergy, drawings, stated.armLength !== undefined, stated.footHeight !== undefined);

  const cos45: Measure = AutoMovieArchetypeMeasure.cos(45);
  const legInset: Measure = AutoMovieArchetypeMeasure.product([
    0.5,
    AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([places, size.seatWidth]), size.leg),
  ]);
  const footrestHalf: Measure = AutoMovieArchetypeMeasure.product([legInset, cos45]);
  const cornerSpan: Measure = AutoMovieArchetypeMeasure.least([
    size.seatWidth,
    form.pan === "round" ? size.seatWidth : size.seatDepth,
  ]);
  const cornerSide: Measure = AutoMovieArchetypeMeasure.product([cornerSpan, cos45]);
  return buildSeat(
    size,
    form,
    places,
    each,
    squeeze,
    fractureEnergy,
    drawings,
    stated.armLength !== undefined,
    stated.footHeight !== undefined,
    { footrestHalf, cornerSide },
  );
}

function buildSeat(
  size: Record<Dimension, Measure>,
  form: AutoMovieArchetypeSeat.IForm,
  places: number,
  each: number,
  squeeze: AutoMovieArchetypeSeat.IPartParams["squeeze"],
  fractureEnergy: AutoMovieArchetypeSeat.IPartParams["fractureEnergy"],
  drawings: AutoMovieArchetypeSeat.IPartParams["drawings"],
  hasArmLength: boolean,
  hasFootHeight: boolean,
  diagonal?: Readonly<{ footrestHalf: Measure; cornerSide: Measure }>,
): IAutoMoviePartAssembly {
  const { seatHeight: height, slab, panel, tube } = size;
  const round = form.pan === "round";
  const width: Measure = AutoMovieArchetypeMeasure.product([places, size.seatWidth]);
  const depth: Measure = round ? width : size.seatDepth;
  const x: Measure = AutoMovieArchetypeMeasure.product([0.5, width]);
  const negX: Measure = AutoMovieArchetypeMeasure.product([-1, x]);
  const z: Measure = AutoMovieArchetypeMeasure.product([0.5, depth]);
  const rear: Measure = AutoMovieArchetypeMeasure.product([-1, z]);
  const under: Measure = AutoMovieArchetypeMeasure.difference(height, slab);
  const softKind: AutoMovieArchetypeMatter.Kind = form.upholstered ? "polyurethaneFoam" : "birch";
  const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, size.leg]);
  const inset: Measure = AutoMovieArchetypeMeasure.difference(x, radius);
  const raised = form.base === "plinth" && hasFootHeight;
  const foot: Measure = raised ? size.footHeight : 0;
  const underside: Measure = raised ? AutoMovieArchetypeMeasure.sum([foot, size.lip]) : 0;

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = { base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") };
  const panPorts: Record<string, IAutoMoviePartPort> = form.base === "column" ? {} : bodyPorts;
  const panSites: Record<string, Site> = {};
  const panMember: string = form.base === "column" ? "swivel" : "body";
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};

  const addBlock = (member: string, mp: Record<string, IAutoMoviePartPort>, key: string, kind: AutoMovieArchetypeMatter.Kind, low: Point, high: Point, share: number, yields?: IAutoMoviePartLeaf["yields"]): void => {
    const id = `${member}-${key}`;
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...AutoMovieArchetypeMatter.weighed(kind),
        shape: {
          type: "box",
          width: AutoMovieArchetypeMeasure.difference(high[0], low[0]),
          height: AutoMovieArchetypeMeasure.difference(high[1], low[1]),
          depth: AutoMovieArchetypeMeasure.difference(high[2], low[2]),
        },
        weight: { type: "allocated", share },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawings?.[id] === undefined ? {} : { drawing: drawings[id] }),
      ...(yields === undefined ? {} : { yields }),
    }));
    mp[`solid-${key}`] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion([
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[0], high[0]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[1], high[1]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[2], high[2]])]),
      ], [0, 0, 0, 1]),
      "support",
    );
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(member, `solid-${key}`), AutoMovieArchetypePart.ref(id, "origin"));
  };

  const addFeet = (key: string, len: Measure, share: number): void => {
    const id = `body-${key}`;
    if (round) {
      uses[id] = AutoMovieArchetypePart.repeat(
        AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
          element: {
            ...AutoMovieArchetypeMatter.weighed("birch"),
            shape: {
              type: "strut",
              from: { part: null, offset: { x: 0, y: 0, z: inset } },
              to: { part: null, offset: { x: 0, y: len, z: inset } },
              wall: { from: { outer: radius, inner: 0 }, to: { outer: radius, inner: 0 } },
            },
            weight: { type: "allocated", share },
          },
          ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
          ...(drawings?.[id] === undefined ? {} : { drawing: drawings[id] }),
        })),
        [{ key: "0" }, { key: "1" }, { key: "2" }, { key: "3" }],
      );
      for (const [copy, deg] of [["0", 45], ["1", 135], ["2", 225], ["3", 315]] as const) {
        bodyPorts[`solid-${key}-${copy}`] = AutoMovieArchetypeLocalFrame.port(
          AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "y", degrees: deg }]),
          "support",
        );
        joins[`${id}-${copy}`] = AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("body", `solid-${key}-${copy}`),
          AutoMovieArchetypePart.ref(id, "origin", copy),
        );
      }
    } else {
      uses[id] = AutoMovieArchetypePart.repeat(
        AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
          element: {
            ...AutoMovieArchetypeMatter.weighed("birch"),
            shape: { type: "tube", stations: [{ y: 0, outer: radius, inner: 0 }, { y: len, outer: radius, inner: 0 }] },
            weight: { type: "allocated", share },
          },
          ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
          ...(drawings?.[id] === undefined ? {} : { drawing: drawings[id] }),
        })),
        [{ key: "frontLeft" }, { key: "frontRight" }, { key: "rearLeft" }, { key: "rearRight" }],
      );
      const cz = AutoMovieArchetypeMeasure.difference(z, radius);
      for (const [copy, fx, fz] of [
        ["frontLeft", inset, cz],
        ["frontRight", AutoMovieArchetypeMeasure.product([-1, inset]), cz],
        ["rearLeft", inset, AutoMovieArchetypeMeasure.product([-1, cz])],
        ["rearRight", AutoMovieArchetypeMeasure.product([-1, inset]), AutoMovieArchetypeMeasure.product([-1, cz])],
      ] as const) {
        bodyPorts[`solid-${key}-${copy}`] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([fx, 0, fz], [0, 0, 0, 1]), "support");
        joins[`${id}-${copy}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", `solid-${key}-${copy}`), AutoMovieArchetypePart.ref(id, "origin", copy));
      }
    }
  };

  const addSite = (member: string, mp: Record<string, IAutoMoviePartPort>, ms: Record<string, Site>, key: string, site: Site): void => {
    mp[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    ms[key] = site;
    ports[key] = AutoMovieArchetypePart.ref(member, key);
    sites[key] = AutoMovieArchetypePart.ref(member, key);
  };

  const groups: IAutoMoviePartAssembly.IGroup[] = [];
  if (form.base === "legs") {
    addFeet("leg", under, 0.4);
    if (form.footrest) {
      const legX = round ? diagonal!.footrestHalf : inset;
      const legZ = round ? legX : AutoMovieArchetypeMeasure.difference(z, radius);
      const barY = AutoMovieArchetypeMeasure.difference(height, size.footrestDrop);
      const thick = AutoMovieArchetypeMeasure.product([0.5, size.footrest]);
      uses["body-footrest"] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          ...AutoMovieArchetypeMatter.weighed("steel"),
          shape: { type: "tube", stations: [{ y: 0, outer: thick, inner: AutoMovieArchetypeMeasure.difference(thick, tube) }, { y: AutoMovieArchetypeMeasure.product([2, legX]), outer: thick, inner: AutoMovieArchetypeMeasure.difference(thick, tube) }] },
          weight: { type: "allocated", share: 0.4 },
        },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      }));
      bodyPorts["solid-footrest"] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([-1, legX]), barY, legZ], [1, 0, 0], [0, 0, 1]), "support");
      joins["body-footrest"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid-footrest"), AutoMovieArchetypePart.ref("body-footrest", "origin"));
      for (const [name, share, mid] of [["footrest", 2, 0], ["leftFootrest", 1, 0.5], ["rightFootrest", 1, -0.5]] as const) {
        addSite(panMember, panPorts, panSites, name, AutoMovieArchetypeContact.grip({
          frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([mid, legX]), barY, legZ], [0, 1, 0], [1, 0, 0]),
          length: AutoMovieArchetypeMeasure.product([share, legX]),
          radius: thick,
        }));
      }
    }
  } else if (form.base === "column") {
    const colR = AutoMovieArchetypeMeasure.product([0.5, size.column]);
    const spokeR = AutoMovieArchetypeMeasure.product([0.5, size.spoke]);
    const casterHalf = AutoMovieArchetypeMeasure.product([0.5, size.casterWidth]);
    const casterR = AutoMovieArchetypeMeasure.product([0.5, size.caster]);
    uses["body-column"] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...AutoMovieArchetypeMatter.weighed("steel"),
        shape: { type: "tube", stations: [{ y: 0, outer: colR, inner: AutoMovieArchetypeMeasure.difference(colR, tube) }, { y: AutoMovieArchetypeMeasure.difference(under, size.hub), outer: colR, inner: AutoMovieArchetypeMeasure.difference(colR, tube) }] },
        weight: { type: "allocated", share: 1.5 },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    bodyPorts["solid-column"] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, size.hub, 0], [0, 0, 0, 1]), "support");
    joins["body-column"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid-column"), AutoMovieArchetypePart.ref("body-column", "origin"));
    const swivelFrame = AutoMovieArchetypeLocalFrame.facing([0, under, 0], [0, 1, 0], [1, 0, 0]);
    bodyPorts.swivelMount = AutoMovieArchetypeLocalFrame.port(swivelFrame, "support");
    panPorts.root = AutoMovieArchetypeLocalFrame.port(swivelFrame, "base");
    joins.swivel = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "swivelMount"), AutoMovieArchetypePart.ref("swivel", "root"), "endless");
    controls.swivel = { joint: "swivel" };
    groups.push({
      count: { name: "spokes", value: form.spokes, least: 3, most: MOST_COPIES, reason: "Three feet stand firm." },
      index: "foot",
      atFirst: {
        uses: {
          "body-spoke": AutoMovieArchetypePart.use(AutoMovieArchetypeCourse.part({
            member: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
              element: {
                ...AutoMovieArchetypeMatter.weighed("steel"),
                shape: {
                  type: "strut",
                  from: { part: null, offset: { x: 0, y: size.caster, z: size.base } },
                  to: { part: null, offset: { x: 0, y: size.hub, z: 0 } },
                  wall: { from: { outer: spokeR, inner: AutoMovieArchetypeMeasure.difference(spokeR, tube) }, to: { outer: spokeR, inner: AutoMovieArchetypeMeasure.difference(spokeR, tube) } },
                },
                weight: { type: "allocated", share: 0.6 },
              },
              ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
            })),
            course: { shape: { type: "circle" }, count: form.spokes, least: 0, first: 0 },
          })),
          "body-caster": AutoMovieArchetypePart.use(AutoMovieArchetypeCourse.part({
            member: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
              element: {
                ...AutoMovieArchetypeMatter.weighed("nylon"),
                shape: {
                  type: "strut",
                  from: { part: null, offset: { x: AutoMovieArchetypeMeasure.product([-1, casterHalf]), y: casterR, z: size.base } },
                  to: { part: null, offset: { x: casterHalf, y: casterR, z: size.base } },
                  wall: { from: { outer: casterR, inner: 0 }, to: { outer: casterR, inner: 0 } },
                },
                weight: { type: "allocated", share: 0.1 },
              },
              ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
            })),
            course: { shape: { type: "circle" }, count: form.spokes, least: 0, first: 0 },
          })),
        },
        childPorts: {
          body: {
            "solid-spoke": AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "support"),
            "solid-caster": AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "support"),
          },
        },
        joins: {
          "body-spoke": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid-spoke"), AutoMovieArchetypePart.ref("body-spoke", "base")),
          "body-caster": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid-caster"), AutoMovieArchetypePart.ref("body-caster", "base")),
        },
      },
    });
  } else {
    const westIn = AutoMovieArchetypeMeasure.sum([negX, panel]);
    const eastIn = AutoMovieArchetypeMeasure.difference(x, panel);
    const backIn = AutoMovieArchetypeMeasure.sum([rear, panel]);
    const frontIn = AutoMovieArchetypeMeasure.difference(z, panel);
    addBlock("body", bodyPorts, "plinthLeft", "birch", [eastIn, underside, rear], [x, under, z], places);
    addBlock("body", bodyPorts, "plinthRight", "birch", [negX, underside, rear], [westIn, under, z], places);
    addBlock("body", bodyPorts, "plinthBack", "birch", [westIn, underside, rear], [eastIn, under, backIn], places);
    addBlock("body", bodyPorts, "plinthFront", "birch", [westIn, underside, frontIn], [eastIn, under, z], places);
    addBlock("body", bodyPorts, "plinthBottom", "birch", [westIn, underside, backIn], [eastIn, AutoMovieArchetypeMeasure.sum([underside, panel]), frontIn], places);
    addBlock("body", bodyPorts, "plinthRoof", "birch", [westIn, AutoMovieArchetypeMeasure.difference(under, panel), backIn], [eastIn, under, frontIn], places);
    if (raised) {
      addFeet("foot", underside, 0.2);
      for (const [name, way] of [["boardFront", 1], ["boardRear", -1]] as const) {
        const bz = AutoMovieArchetypeMeasure.product([way, AutoMovieArchetypeMeasure.difference(z, AutoMovieArchetypeMeasure.product([0.5, size.board]))]);
        addBlock("body", bodyPorts, name, "birch", [negX, foot, AutoMovieArchetypeMeasure.difference(bz, AutoMovieArchetypeMeasure.product([0.5, size.board]))], [x, underside, AutoMovieArchetypeMeasure.sum([bz, AutoMovieArchetypeMeasure.product([0.5, size.board])])], 0.8);
      }
    }
  }

  if (round) {
    uses[`${panMember}-pan`] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...AutoMovieArchetypeMatter.weighed(softKind), shape: { type: "tube", stations: [{ y: 0, outer: x, inner: 0 }, { y: slab, outer: x, inner: 0 }] }, weight: { type: "allocated", share: 1.5 } },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(squeeze === undefined ? {} : { yields: squeeze }),
    }));
    panPorts["solid-pan"] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, under, 0], [0, 0, 0, 1]), "support");
    joins[`${panMember}-pan`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(panMember, "solid-pan"), AutoMovieArchetypePart.ref(`${panMember}-pan`, "origin"));
  } else {
    addBlock(panMember, panPorts, "pan", softKind, [negX, under, rear], [x, height, z], 1.5 * places, squeeze);
  }
  addSite(panMember, panPorts, panSites, "seat", AutoMovieArchetypeContact.seat({ frame: AutoMovieArchetypeLocalFrame.quaternion([0, height, z], [0, 0, 0, 1]), width, depth }));
  if (form.shared) addSite(panMember, panPorts, panSites, "top", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, height, 0], [0, 1, 0], [1, 0, 0]), width, depth }));

  if (form.back !== "none") {
    const reclining = form.back === "reclining";
    const held: Measure = reclining ? AutoMovieArchetypeMeasure.difference(height, AutoMovieArchetypeMeasure.product([0.5, slab])) : form.base === "plinth" ? underside : under;
    const topY: Measure = AutoMovieArchetypeMeasure.sum([height, size.backHeight]);
    const middleZ: Measure = AutoMovieArchetypeMeasure.difference(rear, AutoMovieArchetypeMeasure.product([0.5, panel]));
    const targetMember = reclining ? "recline" : panMember;
    const targetPorts: Record<string, IAutoMoviePartPort> = reclining ? {} : panPorts;
    const targetSites: Record<string, Site> = reclining ? {} : panSites;
    if (reclining) {
      const pinR = AutoMovieArchetypeMeasure.product([0.5, panel]);
      uses[`${panMember}-backPin`] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          ...AutoMovieArchetypeMatter.weighed("steel"),
          shape: { type: "tube", stations: [{ y: 0, outer: pinR, inner: AutoMovieArchetypeMeasure.difference(pinR, tube) }, { y: width, outer: pinR, inner: AutoMovieArchetypeMeasure.difference(pinR, tube) }] },
          weight: { type: "allocated", share: 0.4 },
        },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      }));
      panPorts["solid-backPin"] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([negX, held, rear], [1, 0, 0], [0, 0, 1]), "support");
      joins[`${panMember}-backPin`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(panMember, "solid-backPin"), AutoMovieArchetypePart.ref(`${panMember}-backPin`, "origin"));
      const reclineFrame = AutoMovieArchetypeLocalFrame.facing([0, held, rear], [-1, 0, 0], [0, 0, 1]);
      panPorts.reclineMount = AutoMovieArchetypeLocalFrame.port(reclineFrame, "support");
      targetPorts.root = AutoMovieArchetypeLocalFrame.port(reclineFrame, "base");
      joins.recline = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref(panMember, "reclineMount"), AutoMovieArchetypePart.ref("recline", "root"), [0, size.recline]);
      controls.recline = { joint: "recline" };
    }
    addBlock(targetMember, targetPorts, "back", softKind, [negX, held, AutoMovieArchetypeMeasure.difference(rear, panel)], [x, topY, rear], 1.5 * places);
    addSite(targetMember, targetPorts, targetSites, "back", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([height, AutoMovieArchetypeMeasure.product([0.5, size.backHeight])]), rear], [0, 0, 1], [1, 0, 0]), width, depth: size.backHeight }));
    addSite(targetMember, targetPorts, targetSites, "grip", AutoMovieArchetypeContact.ledge({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.difference(topY, AutoMovieArchetypeMeasure.product([0.5, panel])), middleZ], [0, 0, -1], [1, 0, 0]), length: width, thickness: panel }));
    if (form.upholstered) addSite(targetMember, targetPorts, targetSites, "backTopDrape", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, topY, middleZ], [0, 1, 0], [1, 0, 0]), width, depth: panel }));
    if (reclining) uses.recline = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(targetPorts, targetSites));
  }

  if (form.arms !== "none") {
    const armLen: Measure = hasArmLength ? size.armLength : AutoMovieArchetypeMeasure.product([0.7, depth]);
    const padY: Measure = AutoMovieArchetypeMeasure.sum([height, size.armHeight]);
    const outerX: Measure = AutoMovieArchetypeMeasure.sum([x, size.arm]);
    const frontZ: Measure = AutoMovieArchetypeMeasure.sum([rear, armLen]);
    const midZ: Measure = AutoMovieArchetypeMeasure.sum([rear, AutoMovieArchetypeMeasure.product([0.5, armLen])]);
    const lowY: Measure = form.arms === "posts" ? AutoMovieArchetypeMeasure.difference(padY, panel) : foot;
    for (const [sideName, sign] of [["left", 1], ["right", -1]] as const) {
      addBlock(panMember, panPorts, `${sideName}Arm`, form.arms === "posts" ? "polypropylene" : softKind, [sign === 1 ? x : AutoMovieArchetypeMeasure.product([-1, outerX]), lowY, rear], [sign === 1 ? outerX : negX, padY, frontZ], form.arms === "posts" ? 0.4 : 2);
      addSite(panMember, panPorts, panSites, `${sideName}Arm`, AutoMovieArchetypeContact.pad({
        frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([sign, AutoMovieArchetypeMeasure.sum([x, AutoMovieArchetypeMeasure.product([0.5, size.arm])])]), padY, midZ], [0, 1, 0], [1, 0, 0]),
        width: size.arm,
        depth: armLen,
      }));
      if (form.arms === "posts") {
        const postR = AutoMovieArchetypeMeasure.product([0.5, size.post]);
        uses[`${panMember}-${sideName}ArmPost`] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
          element: {
            ...AutoMovieArchetypeMatter.weighed("steel"),
            shape: {
              type: "strut",
              from: { part: null, offset: { x: AutoMovieArchetypeMeasure.product([sign, AutoMovieArchetypeMeasure.difference(x, postR)]), y: AutoMovieArchetypeMeasure.difference(height, AutoMovieArchetypeMeasure.product([0.5, slab])), z: midZ } },
              to: { part: null, offset: { x: AutoMovieArchetypeMeasure.product([sign, AutoMovieArchetypeMeasure.sum([x, AutoMovieArchetypeMeasure.product([0.5, size.arm])])]), y: lowY, z: midZ } },
              wall: { from: { outer: postR, inner: AutoMovieArchetypeMeasure.difference(postR, tube) }, to: { outer: postR, inner: AutoMovieArchetypeMeasure.difference(postR, tube) } },
            },
            weight: { type: "allocated", share: 0.4 },
          },
          ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
        }));
        panPorts[`solid-${sideName}ArmPost`] = AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "support");
        joins[`${panMember}-${sideName}ArmPost`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(panMember, `solid-${sideName}ArmPost`), AutoMovieArchetypePart.ref(`${panMember}-${sideName}ArmPost`, "origin"));
      }
    }
  }

  if (form.arms === "panels" && form.back !== "none") {
    const sideLen = diagonal!.cornerSide;
    const seatLen = AutoMovieArchetypeMeasure.difference(sideLen, size.cornerGap);
    const reach = AutoMovieArchetypeMeasure.sum([sideLen, AutoMovieArchetypeMeasure.product([0.5, seatLen])]);
    for (const [name, sign] of [["leftCornerSeat", 1], ["rightCornerSeat", -1]] as const) {
      const m = `${name}Frame`;
      const frame = AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([sign, x]), height, rear], [{ axis: "y", degrees: -45 * sign }]);
      panPorts[`${m}Mount`] = AutoMovieArchetypeLocalFrame.port(frame, "support");
      const site: Site = AutoMovieArchetypeContact.seat({ frame: AutoMovieArchetypeLocalFrame.quaternion([0, 0, reach], [0, 0, 0, 1]), width: seatLen, depth: seatLen });
      uses[m] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ root: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"), [name]: AutoMovieArchetypeLocalFrame.port(site.frame, "support") }, { [name]: site }));
      joins[m] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(panMember, `${m}Mount`), AutoMovieArchetypePart.ref(m, "root"));
      ports[name] = AutoMovieArchetypePart.ref(m, name);
      sites[name] = AutoMovieArchetypePart.ref(m, name);
    }
  }

  const gripY: Measure = raised ? AutoMovieArchetypeMeasure.sum([foot, AutoMovieArchetypeMeasure.product([0.5, size.board])]) : AutoMovieArchetypeMeasure.difference(height, AutoMovieArchetypeMeasure.product([0.5, slab]));
  const gripThick: Measure = raised ? size.board : slab;
  const freeLen: Measure = AutoMovieArchetypeMeasure.product([2, size.gripOffset]);
  const hasGrips = raised || (form.base === "legs" && (form.arms === "panels" || form.shared));
  if (hasGrips) {
    const gx: Measure = raised || form.arms === "panels" ? AutoMovieArchetypeMeasure.difference(x, size.gripOffset) : AutoMovieArchetypeMeasure.difference(x, size.gripInset);
    const gz: Measure = raised ? AutoMovieArchetypeMeasure.difference(z, AutoMovieArchetypeMeasure.product([0.5, size.board])) : form.arms === "panels" ? AutoMovieArchetypeMeasure.difference(z, size.gripInset) : AutoMovieArchetypeMeasure.difference(z, size.gripOffset);
    const along: readonly [number, number, number] = raised || form.arms === "panels" ? [1, 0, 0] : [0, 0, 1];
    for (const [key, s, e] of [["frontLeftGrip", 1, 1], ["frontRightGrip", -1, 1], ["rearLeftGrip", 1, -1], ["rearRightGrip", -1, -1]] as const) {
      addSite(panMember, panPorts, panSites, key, AutoMovieArchetypeContact.ledge({
        frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([s, gx]), gripY, AutoMovieArchetypeMeasure.product([e, gz])], [0, -1, 0], along),
        length: freeLen,
        thickness: gripThick,
      }));
    }
  }

  if (form.base === "column") {
    uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, {}));
    uses.swivel = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(panPorts, panSites));
  } else {
    uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, panSites));
  }

  const pairs = ([
    ["leftArm", "rightArm"],
    ["leftCornerSeat", "rightCornerSeat"],
    ["leftFootrest", "rightFootrest"],
    ["frontLeftGrip", "frontRightGrip"],
    ["rearLeftGrip", "rearRightGrip"],
  ] as const).filter(([l]) => l in sites);

  const fragments: IAutoMoviePartAssembly.IFragment[] = fractureEnergy === undefined
    ? []
    : [
        ...(form.base === "legs"
          ? (round
              ? [{ id: "leg", uses: ["body-leg"] }]
              : (["frontLeft", "frontRight", "rearLeft", "rearRight"] as const).map((key) => ({
                  id: `leg-${key}`,
                  uses: [{ use: "body-leg", key }],
                })))
          : []),
        ...(form.base !== "legs" || form.back === "none"
          ? []
          : [{ id: "back", uses: [`${panMember}-back`], sites: ["back", "grip"] }]),
        ...(form.base !== "legs" || form.arms === "none"
          ? []
          : (["left", "right"] as const).map((side) => ({
              id: `arm-${side}`,
              uses: [`${panMember}-${side}Arm`],
              sites: [`${side}Arm`],
            }))),
        ...(form.base === "legs" && form.footrest
          ? [{ id: "footrest", uses: ["body-footrest"], sites: ["footrest", "leftFootrest", "rightFootrest"] }]
          : []),
      ];

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    controls,
    ...(pairs.length === 0 && form.base !== "column" ? {} : {
      rig: {
        symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({ id: "mirror", across: "x", pairs, ...(form.base === "column" ? { opposed: ["swivel"] } : {}) })],
      },
    }),
    ...(groups.length === 0 ? {} : { groups }),
    ...(fractureEnergy === undefined
      ? {}
      : {
          flight: { outcome: { fracture: fractureEnergy } },
          fragments,
        }),
    totalKg: AutoMovieArchetypeMeasure.product([each, places]),
  });
}
