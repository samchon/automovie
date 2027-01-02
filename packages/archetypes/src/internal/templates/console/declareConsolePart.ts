import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeConsole } from "../../../templates/furniture/AutoMovieArchetypeConsole";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const INCH = 0.0254;
const DEFAULT_SPECIMEN_WIDTH = 60 * INCH;

/** Declare a work surface on two end panels before a hollow steel equipment bay. */
import { CONSOLE_SIZES } from "./CONSOLE_SIZES";

export function declareConsolePart(
  params: AutoMovieArchetypeConsole.IPartParams = {},
  sizes: typeof CONSOLE_SIZES = CONSOLE_SIZES,
): IAutoMoviePartAssembly {
  const { size: name, mass = 85, drawings, ...stated } = params;
  const catalogue = name !== undefined && name !== "specimen" ? name : undefined;
  const width: Measure = stated.width ?? (catalogue === undefined ? DEFAULT_SPECIMEN_WIDTH : sizes[catalogue].width ?? DEFAULT_SPECIMEN_WIDTH);
  const height: Measure = stated.height ?? 29 * INCH;
  const depth: Measure = stated.depth ?? 34.625 * INCH;
  const reach: Measure = stated.reach ?? 20 * INCH;
  const slab: Measure = stated.slab ?? 1.125 * INCH;
  const panel: Measure = stated.panel ?? 0.03;
  const sheet: Measure = stated.sheet ?? 0.0015;
  const x: Measure = AutoMovieArchetypeMeasure.product([0.5, width]);
  const bay: Measure = AutoMovieArchetypeMeasure.difference(depth, reach);
  const under: Measure = AutoMovieArchetypeMeasure.difference(height, slab);
  const birch = AutoMovieArchetypeMatter.weighed("birch");
  const steel = AutoMovieArchetypeMatter.weighed("steel");

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
  };
  const bodySites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};

  const addBlock = (
    key: string,
    matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>,
    low: Point,
    high: Point,
    share: number,
  ): void => {
    const id = `body-${key}`;
    const drawing = drawings?.[id];
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...matter,
        shape: {
          type: "box",
          width: AutoMovieArchetypeMeasure.difference(high[0], low[0]),
          height: AutoMovieArchetypeMeasure.difference(high[1], low[1]),
          depth: AutoMovieArchetypeMeasure.difference(high[2], low[2]),
        },
        weight: { type: "allocated", share },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawing === undefined ? {} : { drawing }),
    }));
    bodyPorts[`solid-${key}`] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion([
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[0], high[0]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[1], high[1]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[2], high[2]])]),
      ], [0, 0, 0, 1]),
      "support",
    );
    joins[id] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", `solid-${key}`),
      AutoMovieArchetypePart.ref(id, "origin"),
    );
  };

  addBlock("surface", birch, [AutoMovieArchetypeMeasure.product([-1, x]), under, bay], [x, height, depth], 10);
  addBlock("panelLeft", birch, [AutoMovieArchetypeMeasure.difference(x, panel), 0, bay], [x, under, depth], 7);
  addBlock("panelRight", birch, [AutoMovieArchetypeMeasure.product([-1, x]), 0, bay], [AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([-1, x]), panel]), under, depth], 7);
  addBlock("bayLeft", steel, [AutoMovieArchetypeMeasure.difference(x, sheet), 0, 0], [x, height, bay], 1.5);
  addBlock("bayRight", steel, [AutoMovieArchetypeMeasure.product([-1, x]), 0, 0], [AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([-1, x]), sheet]), height, bay], 1.5);
  addBlock("bayBack", steel, [AutoMovieArchetypeMeasure.product([-1, x]), 0, 0], [x, height, sheet], 1.5);
  addBlock("bayFront", steel, [AutoMovieArchetypeMeasure.product([-1, x]), 0, AutoMovieArchetypeMeasure.difference(bay, sheet)], [x, height, bay], 1.5);
  addBlock("bayBottom", steel, [AutoMovieArchetypeMeasure.product([-1, x]), 0, 0], [x, sheet, bay], 1.5);
  addBlock("bayRoof", steel, [AutoMovieArchetypeMeasure.product([-1, x]), AutoMovieArchetypeMeasure.difference(height, sheet), 0], [x, height, bay], 1.5);

  const addSite = (key: string, site: Site): void => {
    bodyPorts[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    bodySites[key] = site;
    const ref = AutoMovieArchetypePart.ref("body", key);
    ports[key] = ref;
    sites[key] = ref;
  };
  addSite("top", AutoMovieArchetypeContact.top({
    frame: AutoMovieArchetypeLocalFrame.facing(
      [0, height, AutoMovieArchetypeMeasure.difference(depth, AutoMovieArchetypeMeasure.product([0.5, reach]))],
      [0, 1, 0],
      [1, 0, 0],
    ),
    width,
    depth: reach,
  }));
  addSite("edge", AutoMovieArchetypeContact.edge({
    frame: AutoMovieArchetypeLocalFrame.facing([0, height, depth], [0, 1, 0], [1, 0, 0]),
    length: width,
  }));

  const consoleFixed: Partial<Record<"width" | "height" | "slab" | "depth" | "reach" | "sheet", number>> = {};
  if (typeof stated.width === "number") consoleFixed.width = stated.width;
  if (typeof height === "number") consoleFixed.height = height;
  if (typeof slab === "number") consoleFixed.slab = slab;
  if (typeof depth === "number") consoleFixed.depth = depth;
  if (typeof reach === "number") consoleFixed.reach = reach;
  if (typeof sheet === "number") consoleFixed.sheet = sheet;
  const hasFitInputs =
    typeof height === "number" &&
    typeof slab === "number" &&
    typeof depth === "number" &&
    typeof reach === "number" &&
    typeof sheet === "number";

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));
  return AutoMovieArchetypePart.assemble({
    ...(hasFitInputs || catalogue !== undefined
      ? {
          draw: AutoMovieArchetypeDraw.draw<"width" | "height" | "slab" | "depth" | "reach" | "sheet">({
            family: "console",
            units: { width: "m", height: "m", slab: "m", depth: "m", reach: "m", sheet: "m" },
            fixed: consoleFixed,
            ...(catalogue === undefined
              ? {}
              : {
                  choices: {
                    size: {
                      value: catalogue,
                      options: Object.fromEntries(
                        Object.entries(sizes).map(([key, entry]) => [
                          key,
                          {
                            bands: {
                              width: AutoMovieArchetypeDraw.value("m", entry.width!, {
                                type: "estimate",
                                reason: `Nominal ${key} console width.`,
                              }),
                            },
                          },
                        ]),
                      ),
                    },
                  },
                }),
            ...(hasFitInputs
              ? {
                  constraints: [
                    AutoMovieArchetypeDraw.constraint({
                      terms: { height: 1, slab: -1 },
                      minimum: 0,
                      reason: "The end panels stand under the work surface.",
                    }),
                    AutoMovieArchetypeDraw.constraint({
                      terms: { depth: 1, reach: -1, sheet: -2 },
                      minimum: 0,
                      reason: "The bay behind the work surface is hollow.",
                    }),
                  ],
                }
              : {}),
          }),
        }
      : {}),
    base: "body",
    uses,
    joins,
    ports,
    sites,
    totalKg: mass,
  });
}
