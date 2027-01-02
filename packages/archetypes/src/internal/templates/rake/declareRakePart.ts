import { RAKE_REFERENCE } from "./RAKE_REFERENCE";
import { RAKE_COLORS } from "./RAKE_COLORS";
import { RAKE_UNITS } from "./RAKE_UNITS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeRake } from "../../../templates/props/tool/AutoMovieArchetypeRake";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A rake or hoe standing on its individual tines or blade with the handle up. */
export function declareRakePart(
  params: AutoMovieArchetypeRake.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeRake.REFERENCE = RAKE_REFERENCE;
  const colorsInput: typeof AutoMovieArchetypeRake.COLORS = RAKE_COLORS;
  const units: typeof AutoMovieArchetypeRake.UNITS = RAKE_UNITS;
  const kind = params.kind ?? "rake";
  const form = params.form ?? { name: kind, head: kind === "hoe" ? "blade" : "tines" };
  const row = reference[kind];
  const colors = { ...colorsInput, ...params.colors };
  const keys = ["length", "width", "headSize", "reach", "thickness", "bladeHeight", "handleDiameter"];
  const same =
    keys.every((key) => (params as Readonly<Record<string, unknown>>)[key] === undefined) &&
    params.tines === undefined &&
    params.tineGap === undefined &&
    params.handle === undefined;
  const kg = params.kg ?? (same ? row.mass : undefined);
  const length: M = params.length ?? row.length;
  const width: M = params.width ?? row.width;
  const headSize: M = params.headSize ?? 0.03;
  const reach: M = params.reach ?? 0.08;
  const thickness: M = params.thickness ?? (form.head === "blade" ? 0.003 : 0.01);
  const bladeHeight: M = params.bladeHeight ?? 0.1;
  const handleDiameter: M = params.handleDiameter ?? 0.028;
  const tines: number = params.tines ?? 14;
  // Compiler builds no tines when the count violates draw.limits.tines.
  const tinesValid = typeof tines === "number" && tines >= 2 && tines <= 4294967295 && tines % 1 === 0;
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
  const joins: Record<string, IAutoMoviePartFixed> = {};
  const suppliedHandle = params.handle !== undefined;
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    headMount: {
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([0.5, headSize]), 0], []),
      accepts: "support",
    },
    workMount: { frame: identity, accepts: "support" },
    handleMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, headSize, 0], []), accepts: "support" },
  };
  const rootSites: Record<string, AutoMovieArchetypeContact.Site> = suppliedHandle
    ? {}
    : {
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
    rootSites.face = AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [0, 0, AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, headSize]), reach])],
        [0, 0, 1],
        [1, 0, 0],
      ),
      width,
      depth: thickness,
    });
  }
  if (form.head === "tines" && tinesValid) {
    const tineRadius: M = AutoMovieArchetypeMeasure.product([0.5, thickness]);
    const tineLeaf = AutoMovieArchetypeBar.between({
      matter: matter("steel", colors.head, 7850),
      from: [0, 0, 0],
      to: [0, 0, reach],
      radius: tineRadius,
    });
    const tineSpan: M = AutoMovieArchetypeMeasure.difference(width, thickness);
    const halfWidth: M = AutoMovieArchetypeMeasure.product([0.5, tineSpan]);
    const step: M = AutoMovieArchetypeMeasure.ratio(tineSpan, tines - 1);
    for (let i = 0; i < tines; ++i) {
      const x = AutoMovieArchetypeMeasure.difference(
        AutoMovieArchetypeMeasure.product([i, step]),
        halfWidth,
      );
      const id = `tine${i}`;
      ports[`${id}Mount`] = {
        frame: AutoMovieArchetypeLocalFrame.turns([x, tineRadius, AutoMovieArchetypeMeasure.product([0.5, headSize])], []),
        accepts: "support",
      };
      uses[id] = AutoMovieArchetypePart.use(tineLeaf);
      joins[id] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", `${id}Mount`),
        AutoMovieArchetypePart.ref(id, "base"),
      );
    }
  } else if (form.head === "blade") {
    const bladeLeaf = AutoMovieArchetypePart.leaf({
      element: { ...matter("steel", colors.head, 7850), shape: { type: "box", width, height: bladeHeight, depth: thickness } },
      ports: { base: { frame: identity, accepts: "both" } },
    });
    uses.blade = AutoMovieArchetypePart.use(bladeLeaf);
    ports.bladeMount = {
      frame: AutoMovieArchetypeLocalFrame.turns(
        [
          0,
          AutoMovieArchetypeMeasure.product([0.5, bladeHeight]),
          AutoMovieArchetypeMeasure.difference(
            AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, headSize]), reach]),
            AutoMovieArchetypeMeasure.product([0.5, thickness]),
          ),
        ],
        [],
      ),
      accepts: "support",
    };
    joins.blade = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "bladeMount"),
      AutoMovieArchetypePart.ref("blade", "base"),
    );
  }
  const handleLeaf = AutoMovieArchetypeTurned.solid({
    matter: matter("wood", colors.handle, 800),
    stations: [{ y: 0, radius }, { y: AutoMovieArchetypeMeasure.difference(length, headSize), radius }],
  });
  const root = AutoMovieArchetypePart.frame(ports, rootSites);
  const fixed: Partial<Record<"tines" | "length" | "width" | "headSize" | "reach", number>> = { tines };
  if (typeof length === "number") fixed.length = length;
  if (typeof width === "number") fixed.width = width;
  if (typeof headSize === "number") fixed.headSize = headSize;
  if (typeof reach === "number") fixed.reach = reach;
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
              slot: AutoMovieArchetypePart.slot("part" in params.handle ? params.handle.slot : undefined, { mount: "base", sites: { grip: { surface: "point" } } }),
            },
          ),
    },
    joins: {
      head: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "headMount"),
        AutoMovieArchetypePart.ref("head", "base"),
      ),
      handle: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "handleMount"),
        AutoMovieArchetypePart.ref("handle", "base"),
      ),
      ...joins,
    },
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      ...(rootSites.face === undefined ? {} : { face: AutoMovieArchetypePart.ref("root", "face") }),
      grip: suppliedHandle
        ? AutoMovieArchetypePart.ref("handle", "grip")
        : AutoMovieArchetypePart.ref("root", "grip"),
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
    draw: AutoMovieArchetypeDraw.draw({
      family: "rake",
      units: { ...units, tines: "" },
      fixed,
      limits: {
        tines: AutoMovieArchetypeDraw.limitCount<"tines">(2, "Two or more whole tines work the rake.", 4294967295),
        length: AutoMovieArchetypeDraw.limitPositive("m", "Rake length must be positive."),
        width: AutoMovieArchetypeDraw.limitPositive("m", "Head width must be positive."),
      },
    }),
  });
}
