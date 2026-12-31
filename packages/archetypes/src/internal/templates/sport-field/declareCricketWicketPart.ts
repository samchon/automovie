import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { buildAssembly } from "./buildAssembly";
import { SPORT_FIELD_DRAWINGS } from "./SPORT_FIELD_DRAWINGS";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, string>;

const WICKET_UNITS = {
  height: "m", width: "m", diameter: "m", buried: "m", groove: "m", grooveWidth: "m",
  crown: "m", footRun: "m", topRun: "m", grooveFoot: "degrees", grooveTop: "degrees",
  barrelLength: "m", barrelDiameter: "m", longSpigot: "m", shortSpigot: "m",
  spigotDiameter: "m", mass: "kg",
} as const;

type Dimension = keyof typeof WICKET_UNITS;

const WICKET_DRAW: IAutoMovieModelDraw<Dimension> = {
  family: "cricketWicket",
  units: WICKET_UNITS,
  laws: {
    footRun: { type: "offset", distance: "diameter", perpendicular: "grooveWidth", sense: "positive" },
    topRun: { type: "offset", distance: "crown", perpendicular: "grooveWidth", sense: "positive" },
    grooveFoot: { type: "inclination", rise: "grooveWidth", run: "footRun" },
    grooveTop: { type: "inclination", rise: "grooveWidth", run: "topRun" },
  },
};

/** Declare a three-stump cricket wicket with domed grooved tops and optional turned bails across local X. */
export function declareCricketWicketPart(input: {
  readonly height?: Measure;
  readonly width?: Measure;
  readonly diameter?: Measure;
  readonly buried?: Measure;
  readonly groove?: Measure;
  readonly grooveWidth?: Measure;
  readonly crown?: Measure;
  readonly barrelLength?: Measure;
  readonly barrelDiameter?: Measure;
  readonly longSpigot?: Measure;
  readonly shortSpigot?: Measure;
  readonly spigotDiameter?: Measure;
  readonly massKg?: Measure;
  readonly bails?: boolean;
  readonly dislodge?: number;
  readonly colors?: Readonly<Partial<Record<"wood", string>>>;
} = {}): IAutoMoviePartAssembly {
  const bails = input.bails !== false;
  const diameter: Measure = input.diameter ?? 0.0381;
  const bindings: Record<string, Measure> = {
    height: input.height ?? 0.7112,
    width: input.width ?? 0.2286,
    diameter,
    buried: input.buried ?? 0,
    groove: input.groove ?? 0.006,
    grooveWidth: input.grooveWidth ?? AutoMovieArchetypeMeasure.product([0.34, diameter]),
    crown: input.crown ?? AutoMovieArchetypeMeasure.product([0.8, diameter]),
    mass: input.massKg ?? 1.5,
    ...(bails ? {
      barrelLength: input.barrelLength ?? 0.054,
      barrelDiameter: input.barrelDiameter ?? 0.018,
      longSpigot: input.longSpigot ?? 0.035,
      shortSpigot: input.shortSpigot ?? 0.0206,
      spigotDiameter: input.spigotDiameter ?? 0.008,
    } : {}),
  };

  const d = (name: Dimension): Measure => ({ dimension: name });
  const height = d("height");
  const width = d("width");
  const buried = d("buried");
  const groove = d("groove");
  const grooveFoot = d("grooveFoot");
  const grooveTop = d("grooveTop");
  const radius = AutoMovieArchetypeMeasure.product([0.5, d("diameter")]);
  const crownRadius = AutoMovieArchetypeMeasure.product([0.5, d("crown")]);
  const grooveY = AutoMovieArchetypeMeasure.difference(height, groove);
  const stumpFootY = AutoMovieArchetypeMeasure.product([-1, buried]);
  const stumpHeight = AutoMovieArchetypeMeasure.difference(grooveY, stumpFootY);
  const stumpMidY = AutoMovieArchetypeMeasure.sum([stumpFootY, AutoMovieArchetypeMeasure.product([0.5, stumpHeight])]);
  const outerX = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(width, d("diameter"))]);
  const color = input.colors?.wood ?? "#d2a679";

  const parts: Record<string, Parameters<typeof buildAssembly>[0]["parts"][string]> = {};
  const sites: Record<string, Bind<IAutoMoviePartLeaf.ISurface>> = {};
  const stumps: readonly (readonly [string, Measure])[] = [
    ["leftStump", AutoMovieArchetypeMeasure.product([-1, outerX])],
    ["middleStump", 0],
    ["rightStump", outerX],
  ];

  for (const [name, x] of stumps) {
    parts[name] = {
      shape: { type: "tube", stations: [{ y: 0, outer: radius }, { y: stumpHeight, outer: radius }] },
      at: [x, stumpFootY, 0],
      material: "wood",
      color,
      weight: { type: "allocated" },
      drawing: SPORT_FIELD_DRAWINGS.stump,
    };
    for (const [side, from] of [["Front", 0], ["Back", 180]] as const) {
      parts[`${name}${side}`] = {
        shape: {
          type: "loft",
          outer: [
            {
              y: 0,
              radius,
              arc: {
                from: AutoMovieArchetypeMeasure.sum([from, grooveFoot]),
                to: AutoMovieArchetypeMeasure.difference(from + 180, grooveFoot),
              },
            },
            {
              y: groove,
              radius: crownRadius,
              arc: {
                from: AutoMovieArchetypeMeasure.sum([from, grooveTop]),
                to: AutoMovieArchetypeMeasure.difference(from + 180, grooveTop),
              },
            },
          ],
        },
        at: [x, grooveY, 0],
        material: "wood",
        color,
        weight: { type: "allocated" },
      };
    }
    sites[name] = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([x, stumpMidY, 0], []),
    });
  }

  if (bails) {
    const spigotR = AutoMovieArchetypeMeasure.product([0.5, d("spigotDiameter")]);
    const barrelR = AutoMovieArchetypeMeasure.product([0.5, d("barrelDiameter")]);
    const halfBarrel = AutoMovieArchetypeMeasure.product([0.5, d("barrelLength")]);
    const bailY = AutoMovieArchetypeMeasure.sum([grooveY, spigotR]);
    const halfSpan = AutoMovieArchetypeMeasure.product([0.5, outerX]);

    for (const [name, sign] of [["leftBail", -1], ["rightBail", 1]] as const) {
      const cx = AutoMovieArchetypeMeasure.product([sign, halfSpan]);
      parts[name] = {
        shape: {
          type: "strut",
          radius: barrelR,
          from: { part: null, offset: { x: AutoMovieArchetypeMeasure.difference(cx, halfBarrel), y: bailY, z: 0 } },
          to: { part: null, offset: { x: AutoMovieArchetypeMeasure.sum([cx, halfBarrel]), y: bailY, z: 0 } },
        },
        material: "wood",
        color,
        weight: { type: "allocated" },
        drawing: SPORT_FIELD_DRAWINGS.bail,
      };
      parts[`${name}Spigot`] = {
        shape: {
          type: "strut",
          radius: spigotR,
          from: {
            part: null,
            offset: {
              x: AutoMovieArchetypeMeasure.sum([
                cx,
                AutoMovieArchetypeMeasure.product([-sign, AutoMovieArchetypeMeasure.sum([halfBarrel, d("shortSpigot")])]),
              ]),
              y: bailY,
              z: 0,
            },
          },
          to: {
            part: null,
            offset: {
              x: AutoMovieArchetypeMeasure.sum([
                cx,
                AutoMovieArchetypeMeasure.product([sign, AutoMovieArchetypeMeasure.sum([halfBarrel, d("longSpigot")])]),
              ]),
              y: bailY,
              z: 0,
            },
          },
        },
        material: "wood",
        color,
        weight: { type: "allocated" },
        drawing: SPORT_FIELD_DRAWINGS.bar,
      };
      sites[name] = AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.turns([cx, bailY, 0], []),
      });
    }
  }

  const built = buildAssembly({
    parts,
    sites,
    totalKg: d("mass"),
    rig: {
      symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({
        id: "wicketSides",
        across: "x",
        pairs: [
          ["leftStump", "rightStump"],
          ...(bails ? [["leftBail", "rightBail"] as const] : []),
        ],
      })],
    },
  });

  const wicket: IAutoMoviePartAssembly = bails
    ? {
        ...built,
        fragments: (["leftBail", "rightBail"] as const).map((name) => ({
          id: `${name}Off`,
          uses: [name, `${name}Spigot`],
          sites: [name],
        })),
        ...(input.dislodge === undefined ? {} : { flight: { outcome: { fracture: input.dislodge } } }),
      }
    : built;

  const forwardedSites = Object.fromEntries(
    Object.keys(sites).map((name) => [name, AutoMovieArchetypePart.ref("drawn", name)]),
  );

  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(wicket, { draw: WICKET_DRAW, bindings }) },
    joins: {},
    ports: { base: AutoMovieArchetypePart.ref("drawn", "base") },
    sites: forwardedSites,
    ...(bails
      ? {
          fragments: (["leftBail", "rightBail"] as const).map((name) => ({
            id: `${name}Off`,
            uses: [{ use: "drawn", fragment: `${name}Off` }],
            sites: [name],
          })),
          ...(input.dislodge === undefined ? {} : { flight: { use: "drawn" } }),
        }
      : {}),
  });
}
