import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeSideDrum } from "../../../templates/music/AutoMovieArchetypeSideDrum";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const WOOD = AutoMovieArchetypeMatter.weighed("wood");
const PLASTIC = AutoMovieArchetypeMatter.weighed("plastic");
const STEEL = AutoMovieArchetypeMatter.weighed("steel");
const DEFAULT_BUILD: AutoMovieArchetypeSideDrum.IBuild = {
  shell: 0.02,
  skin: 0.004,
  hoop: { wide: 1.05, height: 0.12, proud: 0.02 },
  rods: { count: 8, thick: 0.014, lug: { wide: 0.04, high: 0.25 } },
  snares: { count: 12, long: 0.9, wide: 0.22, thick: 0.004 },
};

/** A side drum standing on its lower hoop, with tension rods and snares under the lower skin. */
export function declareSideDrumPart(params: AutoMovieArchetypeSideDrum.IPartParams = {}): IAutoMoviePartAssembly {
  const diameter: Measure = params.diameter ?? 14 * AutoMovieArchetypeUnits.INCH;
  const depth: Measure = params.depth ?? AutoMovieArchetypeUnits.FOOT;
  const build: AutoMovieArchetypeSideDrum.IBuild = { ...DEFAULT_BUILD, ...params.build };
  const { shell, skin, hoop, rods, snares } = build;
  const kg: number | undefined = params.kg ?? (Object.keys(params).length === 0 ? 6 : undefined);
  const w = (density: number) => (kg === undefined ? { type: "density" as const, kgPerM3: density } : { type: "allocated" as const, density });

  const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const foot: Measure = AutoMovieArchetypeMeasure.product([hoop.proud, depth]);
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = { base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") };

  const addLayer = (key: string, matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>, outer: Measure, inner: Measure, from: Measure, to: Measure, density: number): void => {
    const h = AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(to, from), depth]);
    const y = AutoMovieArchetypeMeasure.sum([foot, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([from, to]), depth])]);
    uses[key] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...matter,
        shape: { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, h]), outer, inner }, { y: AutoMovieArchetypeMeasure.product([0.5, h]), outer, inner }] },
        weight: w(density),
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    bodyPorts[`piece:${key}`] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, y, 0], [0, 0, 0, 1]), "support");
    joins[key] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", `piece:${key}`), AutoMovieArchetypePart.ref(key, "origin"));
  };

  const upperSkinFrom: Measure = AutoMovieArchetypeMeasure.difference(1, skin);
  const topHoopFrom: Measure = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.sum([1, hoop.proud]), hoop.height);
  const topHoopTo: Measure = AutoMovieArchetypeMeasure.sum([1, hoop.proud]);
  const lowHoopFrom: Measure = AutoMovieArchetypeMeasure.product([-1, hoop.proud]);
  const lowHoopTo: Measure = AutoMovieArchetypeMeasure.difference(hoop.height, hoop.proud);
  addLayer("shell", WOOD, radius, AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(0.5, shell), diameter]), skin, upperSkinFrom, 800);
  addLayer("shellHead", PLASTIC, radius, 0, upperSkinFrom, 1, 285);
  addLayer("shellResonant", PLASTIC, radius, 0, 0, skin, 285);
  addLayer("shellHoop", STEEL, AutoMovieArchetypeMeasure.product([hoop.wide, radius]), radius, topHoopFrom, topHoopTo, 3773);
  addLayer("shellResonantHoop", STEEL, AutoMovieArchetypeMeasure.product([hoop.wide, radius]), radius, lowHoopFrom, lowHoopTo, 3773);

  const groups: IAutoMoviePartAssembly.IGroup[] = [];
  if (rods !== null) {
    const rim = AutoMovieArchetypeMeasure.product([0.5, hoop.wide, diameter]);
    const wall = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(1, shell), diameter]);
    const rodLen = AutoMovieArchetypeMeasure.product([
      AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.sum([1, AutoMovieArchetypeMeasure.product([2, hoop.proud])]), hoop.height),
      depth,
    ]);
    const rodR = AutoMovieArchetypeMeasure.product([0.5, rods.thick, diameter]);
    const angle = AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.sum([0.5, AutoMovieArchetypeMeasure.quantity("{rod.previous}")]), 360]), rods.count);
    groups.push({
      count: { name: "rods", value: rods.count, least: 1, most: 0xffff_ffff, reason: "Each rod holds its own lug." },
      index: "rod",
      first: 1,
      each: {
        uses: {
          "bearing{rod}Frame": AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
            base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
            "piece:rod{rod}": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([rim, AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.sum([0.5, hoop.proud]), depth]), 0], [0, 0, 0, 1]), "support"),
            "piece:lug{rod}": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([rim, wall])]), AutoMovieArchetypeMeasure.sum([foot, AutoMovieArchetypeMeasure.product([0.5, depth])]), 0], [0, 0, 0, 1]), "support"),
          }, {})),
          "rod{rod}": AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
            element: { ...STEEL, shape: { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, rodLen]), outer: rodR, inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.5, rodLen]), outer: rodR, inner: 0 }] }, weight: w(7850) },
            ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
          })),
          "lug{rod}": AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
            element: { ...STEEL, shape: { type: "box", width: AutoMovieArchetypeMeasure.difference(rim, wall), height: AutoMovieArchetypeMeasure.product([rods.lug.high, depth]), depth: AutoMovieArchetypeMeasure.product([rods.lug.wide, diameter]) }, weight: w(7850) },
            ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
          })),
        },
        childPorts: {
          body: {
            "mount:bearing{rod}": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "y", degrees: angle }]), "support"),
          },
        },
        joins: {
          "bearing{rod}": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "mount:bearing{rod}"), AutoMovieArchetypePart.ref("bearing{rod}Frame", "base")),
          "rod{rod}": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("bearing{rod}Frame", "piece:rod{rod}"), AutoMovieArchetypePart.ref("rod{rod}", "origin")),
          "lug{rod}": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("bearing{rod}Frame", "piece:lug{rod}"), AutoMovieArchetypePart.ref("lug{rod}", "origin")),
        },
      },
    });
  }
  if (snares !== null) {
    const strand = AutoMovieArchetypeMeasure.product([0.5, snares.thick, diameter]);
    const snareLen = AutoMovieArchetypeMeasure.product([snares.long, diameter]);
    const fraction = AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.quantity("{snare.previous}"), AutoMovieArchetypeMeasure.difference(snares.count, 1));
    const pz = AutoMovieArchetypeMeasure.product([snares.wide, AutoMovieArchetypeMeasure.difference(fraction, 0.5), diameter]);
    groups.push({
      count: { name: "snares", value: snares.count, least: 2, most: 0xffff_ffff, reason: "Two outer strands span the snare width." },
      index: "snare",
      first: 1,
      each: {
        uses: {
          "snare{snare}": AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
            element: { ...STEEL, shape: { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, snareLen]), outer: strand, inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.5, snareLen]), outer: strand, inner: 0 }] }, weight: w(7850) },
            ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
          })),
        },
        childPorts: {
          body: {
            "piece:snare{snare}": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.difference(foot, strand), pz], [1, 0, 0], [0, 1, 0]), "support"),
          },
        },
        joins: {
          "snare{snare}": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:snare{snare}"), AutoMovieArchetypePart.ref("snare{snare}", "origin")),
        },
      },
    });
  }

  const headSite: Site = AutoMovieArchetypeContact.round({
    frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([foot, depth]), 0], [0, 1, 0], [1, 0, 0]),
    radius,
    material: "plastic",
  });
  const slingSite: Site = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([radius, AutoMovieArchetypeMeasure.sum([foot, AutoMovieArchetypeMeasure.product([topHoopFrom, depth])]), 0], [0, 1, 0], [1, 0, 0]),
    material: "steel",
  });
  bodyPorts.head = AutoMovieArchetypeLocalFrame.port(headSite.frame, "support");
  bodyPorts.sling = AutoMovieArchetypeLocalFrame.port(slingSite.frame, "support");
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, { head: headSite, sling: slingSite }));

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      head: AutoMovieArchetypePart.ref("body", "head"),
      sling: AutoMovieArchetypePart.ref("body", "sling"),
    },
    sites: {
      head: AutoMovieArchetypePart.ref("body", "head"),
      sling: AutoMovieArchetypePart.ref("body", "sling"),
    },
    ...(groups.length === 0 ? {} : { groups }),
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}
