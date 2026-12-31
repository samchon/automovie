import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeRake } from "../../../templates/props/tool/AutoMovieArchetypeRake";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A rake or hoe standing on its tines or blade with the handle up. */
export function declareRakePart(
  params: AutoMovieArchetypeRake.IPartParams,
  reference: typeof AutoMovieArchetypeRake.REFERENCE,
  colorsInput: typeof AutoMovieArchetypeRake.COLORS,
  units: typeof AutoMovieArchetypeRake.UNITS,
): IAutoMoviePartAssembly {
  const kind = params.kind ?? "rake";
  const form = params.form ?? { name: kind, head: kind === "hoe" ? "blade" : "tines" };
  const row = reference[kind];
  const colors = { ...colorsInput, ...params.colors };
  const keys = ["length", "width", "headSize", "reach", "thickness", "bladeHeight", "handleDiameter"];
  const same = keys.every((key) => (params as Readonly<Record<string, unknown>>)[key] === undefined) &&
    params.tines === undefined && params.tineGap === undefined && params.handle === undefined;
  const kg = params.kg ?? (same ? row.mass : undefined);
  const length: M = params.length ?? row.length;
  const width: M = params.width ?? row.width;
  const headSize: M = params.headSize ?? 0.03;
  const reach: M = params.reach ?? 0.08;
  const thickness: M = params.thickness ?? (form.head === "blade" ? 0.003 : 0.01);
  const bladeHeight: M = params.bladeHeight ?? 0.1;
  const handleDiameter: M = params.handleDiameter ?? 0.028;
  const tines: number = params.tines ?? 14;
  const tinesValid = tines >= 2 && tines <= 4294967295 && tines % 1 === 0;
  const radius = AutoMovieArchetypeMeasure.product([0.5, handleDiameter]);
  const allocated = kg !== undefined;
  const matter = (material: string, color: string, density: number) => ({
    material,
    color,
    weight: allocated ? { type: "allocated" as const } : { type: "density" as const, kgPerM3: density },
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const headLeaf = AutoMovieArchetypePart.leaf({
    element: { ...matter("steel", colors.head, 7850), shape: { type: "box", width, height: headSize, depth: headSize } },
    ports: { base: { frame: identity, accepts: "both" } },
  });
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {
    head: AutoMovieArchetypePart.use(headLeaf),
  };
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    headMount: {
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([0.5, headSize]), 0], []),
      accepts: "base",
    },
    workMount: { frame: identity, accepts: "base" },
    handleMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, headSize, 0], []), accepts: "base" },
  };
  const sites: Record<string, AutoMovieArchetypeContact.Site> = {
    grip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [0, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([headSize, length])]), 0],
        [0, 0, -1],
        [0, 1, 0],
      ),
      length: AutoMovieArchetypeMeasure.difference(length, headSize),
      radius,
    }),
  };
  if (form.head === "blade" || tinesValid) {
    sites.face = AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.facing([
        0,
        0,
        AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, headSize]), reach]),
      ], [0, 0, 1], [1, 0, 0]),
      width,
      depth: thickness,
    });
  }
  if (form.head === "tines" && tinesValid) {
    const tineLeaf = AutoMovieArchetypePart.leaf({
      element: { ...matter("steel", colors.head, 7850), shape: { type: "box", width, height: thickness, depth: reach } },
      ports: { base: { frame: identity, accepts: "both" } },
    });
    uses.tines = AutoMovieArchetypePart.use(tineLeaf);
    ports.tineMount = {
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([0.5, thickness]), AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, headSize]), AutoMovieArchetypeMeasure.product([0.5, reach])])], []),
      accepts: "base",
    };
  } else if (form.head === "blade") {
    const bladeLeaf = AutoMovieArchetypePart.leaf({
      element: { ...matter("steel", colors.head, 7850), shape: { type: "box", width, height: bladeHeight, depth: thickness } },
      ports: { base: { frame: identity, accepts: "both" } },
    });
    uses.blade = AutoMovieArchetypePart.use(bladeLeaf);
    ports.bladeMount = {
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([0.5, bladeHeight]), AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, headSize]), reach]), AutoMovieArchetypeMeasure.product([0.5, thickness]))], []),
      accepts: "base",
    };
  }
  const handleLeaf = AutoMovieArchetypeTurned.solid({
    matter: matter("wood", colors.handle, 800),
    stations: [{ y: 0, radius }, { y: AutoMovieArchetypeMeasure.difference(length, headSize), radius }],
  });
  const root = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: {
      root: AutoMovieArchetypePart.use(root),
      ...uses,
      handle: params.handle === undefined
        ? AutoMovieArchetypePart.use(handleLeaf)
        : AutoMovieArchetypePart.use(
            "part" in params.handle ? params.handle.part : params.handle,
            {
              ...("part" in params.handle ? params.handle : {}),
              slot: { demand: { mount: "base" } },
            },
          ),
    },
    joins: {
      head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "headMount"), AutoMovieArchetypePart.ref("head", "base")),
      handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "handleMount"), AutoMovieArchetypePart.ref("handle", "base")),
      ...(uses.tines === undefined ? {} : {
        tines: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "tineMount"), AutoMovieArchetypePart.ref("tines", "base")),
      }),
      ...(uses.blade === undefined ? {} : {
        blade: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "bladeMount"), AutoMovieArchetypePart.ref("blade", "base")),
      }),
    },
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      ...(sites.face === undefined ? {} : { face: AutoMovieArchetypePart.ref("root", "face") }),
      grip: AutoMovieArchetypePart.ref("root", "grip"),
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
    draw: AutoMovieArchetypeDraw.draw({
      family: "rake",
      units: { ...units, tines: "" },
      fixed: { tines },
      limits: { tines: AutoMovieArchetypeDraw.limitCount<"tines">(2, "Two or more whole tines work the rake.", 4294967295) },
    }),
  });
}
