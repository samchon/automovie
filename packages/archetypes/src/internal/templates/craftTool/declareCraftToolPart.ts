import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeCraftTool } from "../../../templates/props/tool/AutoMovieArchetypeCraftTool";

type M = IAutoMovieModelDeclaration.IExpression<string>;

const SIZES: Readonly<Record<AutoMovieArchetypeCraftTool.Kind, Readonly<Record<string, number>>>> = {
  paintbrush: { length: 0.28, radius: 0.004, grip: 0.11, tipLength: 0.03, tipRadius: 0.0025, ferrule: 0.012, belly: 0.008, bellyHeight: 0.015 },
  baton: { length: 0.4, radius: 0.004, grip: 0.08 },
  needle: { length: 0.045, radius: 0.0005, grip: 0.015, eye: 0.006 },
  knittingNeedle: { length: 0.35, radius: 0.0015, grip: 0.05, tipLength: 0.02, stitch: 0.01, knob: 0.0025, knobLength: 0.006 },
  loopTool: { length: 0.18, radius: 0.004, grip: 0.09, loop: 0.008, wire: 0.0005 },
};

/** A slender hand tool worked by its tip, along +Z from butt to tip. */
export function declareCraftToolPart(
  params: AutoMovieArchetypeCraftTool.IPartParams,
  forms: typeof AutoMovieArchetypeCraftTool.FORMS,
  colorsInput: typeof AutoMovieArchetypeCraftTool.COLORS,
  units: typeof AutoMovieArchetypeCraftTool.UNITS,
): IAutoMoviePartAssembly {
  const kind = params.kind ?? "paintbrush";
  const form = params.form ?? forms[kind];
  const defaults = SIZES[kind];
  const colors = { ...colorsInput[form.material], ...params.colors };
  const get = (key: string, fallback = 0): M =>
    ((params as Readonly<Record<string, unknown>>)[key] as M | undefined) ?? defaults[key] ?? fallback;
  const length = get("length");
  const radius = get("radius");
  const gripLength = get("grip");
  const tipLength = get("tipLength");
  const tipRadius = get("tipRadius");
  const knob = get("knob", 0.0025);
  const knobLength = get("knobLength", 0.006);
  const loop = get("loop");
  const wire = get("wire");
  const kg = params.kg;
  const allocated = kg !== undefined;
  const matter = (material: string, color: string, density: number) => ({
    material,
    color,
    weight: allocated ? { type: "allocated" as const } : { type: "density" as const, kgPerM3: density },
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const alongZ = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: 90 }]);
  const atZ = (z: M): ReturnType<typeof AutoMovieArchetypeLocalFrame.turns> =>
    AutoMovieArchetypeLocalFrame.turns([0, 0, z], [{ axis: "x", degrees: 90 }]);
  const shaftEnd = form.end === "hairs"
    ? AutoMovieArchetypeMeasure.difference(length, tipLength)
    : length;
  const shaftLeaf = AutoMovieArchetypeTurned.solid({
    matter: matter(form.material, colors.shaft, form.material === "steel" ? 7850 : 800),
    stations: [{ y: 0, radius }, { y: shaftEnd, radius }],
  });
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {
    shaft: params.handle === undefined
      ? AutoMovieArchetypePart.use(shaftLeaf)
      : (() => {
          const supplied = params.handle!;
          if (!("part" in supplied)) return AutoMovieArchetypePart.use(supplied, { slot: { demand: { mount: "base" } } });
          const { part: inner, ...rest } = supplied;
          return AutoMovieArchetypePart.use(inner, { ...rest, slot: { demand: { mount: "base" } } });
        })(),
  };
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed>> = {
    shaft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "shaftMount"), AutoMovieArchetypePart.ref("shaft", "base")),
  };
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    shaftMount: { frame: alongZ, accepts: "base" },
  };
  if (form.end === "hairs") {
    const hairs = AutoMovieArchetypeTurned.solid({
      matter: matter("fabric", colors.hairs, 575),
      stations: [
        { y: 0, radius },
        { y: AutoMovieArchetypeMeasure.product([0.5, tipLength]), radius: AutoMovieArchetypeMeasure.greatest([radius, tipRadius]) },
        { y: tipLength, radius: tipRadius },
      ],
    });
    ports.hairsMount = { frame: atZ(shaftEnd), accepts: "base" };
    uses.hairs = AutoMovieArchetypePart.use(hairs);
    joins.hairs = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "hairsMount"), AutoMovieArchetypePart.ref("hairs", "base"));
  } else if (form.end === "loop") {
    const loopLeaf = AutoMovieArchetypeTurned.torus({
      matter: matter("steel", colors.loop, 7850),
      radius: loop,
      tube: wire,
    });
    ports.loopMount = { frame: atZ(AutoMovieArchetypeMeasure.difference(length, loop)), accepts: "base" };
    uses.loop = AutoMovieArchetypePart.use(loopLeaf);
    joins.loop = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "loopMount"), AutoMovieArchetypePart.ref("loop", "base"));
  }
  if (form.butt !== "plain" && form.butt !== "eye") {
    const knobLeaf = AutoMovieArchetypeTurned.solid({
      matter: matter(form.butt.material === "cork" ? "cork" : "wood", form.butt.material === "cork" ? colors.cork : colors.knob, form.butt.material === "cork" ? 240 : 800),
      stations: [{ y: 0, radius: knob }, { y: knobLength, radius: knob }],
    });
    ports.knobMount = { frame: atZ(0), accepts: "base" };
    uses.knob = AutoMovieArchetypePart.use(knobLeaf);
    joins.knob = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "knobMount"), AutoMovieArchetypePart.ref("knob", "base"));
  }
  const heldRadius = form.butt !== "plain" && form.butt !== "eye" && form.butt.held ? knob : radius;
  const sites: Record<string, AutoMovieArchetypeContact.Site> = {
    grip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, AutoMovieArchetypeMeasure.product([0.5, gripLength])], [0, -1, 0], [0, 0, 1]),
      length: gripLength,
      radius: heldRadius,
    }),
    tip: AutoMovieArchetypeContact.tip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, length], [0, 0, 1], [1, 0, 0]),
    }),
  };
  if (form.end === "point" && form.stitch) {
    sites.stitch = AutoMovieArchetypeContact.pad({
      frame: AutoMovieArchetypeLocalFrame.facing([0, radius, AutoMovieArchetypeMeasure.difference(length, get("stitch"))], [0, 1, 0], [1, 0, 0]),
      width: AutoMovieArchetypeMeasure.product([2, radius]),
      depth: AutoMovieArchetypeMeasure.product([2, radius]),
    });
  }
  if (form.butt === "eye") {
    sites.eye = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, AutoMovieArchetypeMeasure.product([0.5, get("eye")])], []),
    });
  }
  const root = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: { root: AutoMovieArchetypePart.use(root), ...uses },
    joins,
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: Object.fromEntries(Object.keys(sites).map((name) => [name, AutoMovieArchetypePart.ref("root", name)])),
    ...(kg === undefined ? {} : { totalKg: kg }),
    draw: {
      family: "craftTool",
      units,
      choices: { kind: { value: kind, options: { paintbrush: {}, baton: {}, needle: {}, knittingNeedle: {}, loopTool: {} } } },
    },
  });
}
